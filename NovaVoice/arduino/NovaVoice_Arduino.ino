/*
  NovaVoice Arduino UNO Firmware
  ===============================
  Controls HC-SR04 Ultrasonic Sensor, SG90 Servo Motor (Gate), and LED Indicator.
  Communicates over USB Serial (9600 baud) with Python NovaVoice Assistant.
  
  Hardware Wiring:
  - HC-SR04 Ultrasonic Sensor: Trig -> Pin 9, Echo -> Pin 8, VCC -> 5V, GND -> GND
  - SG90 Servo Motor: Signal -> Pin 10, VCC -> 5V, GND -> GND
  - LED: Anode (+) -> Pin 13 (with 220Ω resistor), Cathode (-) -> GND
*/

#include <Servo.h>

// Pin Definitions
const int TRIG_PIN = 9;
const int ECHO_PIN = 8;
const int SERVO_PIN = 10;
const int LED_PIN = 13;

// Objects & Variables
Servo gateServo;
bool sentinelEnabled = false;
bool objectDetectedState = false;
unsigned long lastDistanceCheckTime = 0;
const unsigned long DISTANCE_CHECK_INTERVAL = 300; // ms

// Positions
const int SERVO_CLOSED_POS = 0;   // Degrees
const int SERVO_OPEN_POS = 90;    // Degrees

void setup() {
  Serial.begin(9600);
  
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  
  gateServo.attach(SERVO_PIN);
  gateServo.write(SERVO_CLOSED_POS); // Initial state: gate closed
  digitalWrite(LED_PIN, LOW);         // Initial state: LED off

  // Send ready signal to Python
  Serial.println("ARDUINO_READY");
}

long measureDistanceCM() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long duration = pulseIn(ECHO_PIN, HIGH, 30000); // 30ms timeout (~5m max)
  if (duration == 0) {
    return 999; // Out of range or sensor timeout
  }
  long distanceCm = duration * 0.034 / 2;
  return distanceCm;
}

void processCommand(String cmd) {
  cmd.trim();
  cmd.toUpperCase();

  if (cmd == "OPEN") {
    gateServo.write(SERVO_OPEN_POS);
    digitalWrite(LED_PIN, HIGH); // Flash LED on gate open
    delay(200);
    digitalWrite(LED_PIN, LOW);
    Serial.println("ACK:GATE_OPENED");
  } 
  else if (cmd == "CLOSE") {
    gateServo.write(SERVO_CLOSED_POS);
    Serial.println("ACK:GATE_CLOSED");
  } 
  else if (cmd == "LEDON") {
    digitalWrite(LED_PIN, HIGH);
    Serial.println("ACK:LED_ON");
  } 
  else if (cmd == "LEDOFF") {
    digitalWrite(LED_PIN, LOW);
    Serial.println("ACK:LED_OFF");
  } 
  else if (cmd == "START") {
    sentinelEnabled = true;
    Serial.println("ACK:SENTINEL_ENABLED");
  } 
  else if (cmd == "STOP") {
    sentinelEnabled = false;
    objectDetectedState = false;
    Serial.println("ACK:SENTINEL_DISABLED");
  } 
  else if (cmd == "STATUS") {
    long currentDist = measureDistanceCM();
    Serial.print("DIST:");
    Serial.println(currentDist);
  }
}

void loop() {
  // 1. Read commands from Python Serial
  if (Serial.available() > 0) {
    String inputString = Serial.readStringUntil('\n');
    processCommand(inputString);
  }

  // 2. Continuous Sentinel Ultrasonic Monitoring
  if (sentinelEnabled) {
    unsigned long currentMillis = millis();
    if (currentMillis - lastDistanceCheckTime >= DISTANCE_CHECK_INTERVAL) {
      lastDistanceCheckTime = currentMillis;

      long dist = measureDistanceCM();
      
      // Periodically report distance telemetry
      Serial.print("DIST:");
      Serial.println(dist);

      // Check object proximity threshold (15 cm)
      if (dist > 0 && dist <= 15) {
        if (!objectDetectedState) {
          objectDetectedState = true;
          digitalWrite(LED_PIN, HIGH);
          Serial.println("OBJECT");
        }
      } else {
        if (objectDetectedState) {
          objectDetectedState = false;
          digitalWrite(LED_PIN, LOW);
          Serial.println("CLEAR");
        }
      }
    }
  }

  delay(10);
}
