import { CodeFile } from "../types";

export const PROJECT_CODE_FILES: CodeFile[] = [
  {
    path: "NovaVoice/main.py",
    filename: "main.py",
    language: "python",
    description: "Main infinite loop: listens for wake word 'Nova', analyzes commands via Gemini, and drives serial commands.",
    content: `"""
NovaVoice Main Application Entrypoint
====================================
Infinite event loop listening for wake word "Nova", processing speech, sending intents to Gemini AI,
and driving USB serial communication with Arduino hardware.

Run: python main.py
"""

import sys
import time
from assistant import NovaVoiceAssistant
from config import WAKE_WORD, LogColors

def print_banner():
    banner = f"""
{LogColors.CYAN}{LogColors.BOLD}
===================================================================
                  NOVAVOICE AI VOICE ASSISTANT
             Arduino UNO USB Serial Brain Controller
==================================================================={LogColors.RESET}
{LogColors.GREEN}✔ Serial Port: USB Auto-Detect (Arduino UNO)
✔ LLM Engine:  Google Gemini API (JSON Intent Schema)
✔ Voice Synth: SpeechRecognition + pyttsx3
✔ Devices:     HC-SR04 Ultrasonic | SG90 Servo Gate | LED Indicator{LogColors.RESET}
===================================================================
"""
    print(banner)

def main():
    print_banner()
    
    assistant = NovaVoiceAssistant()
    assistant.start()

    print(f"\\n{LogColors.GREEN}[SYSTEM READY] Say '{WAKE_WORD.upper()}' to activate NovaVoice... (Press Ctrl+C to quit){LogColors.RESET}\\n")

    try:
        while True:
            try:
                heard_text = assistant.voice.listen(prompt_text=f"Listening for wake word ('{WAKE_WORD}')...")
                
                if not heard_text:
                    time.sleep(0.1)
                    continue

                if WAKE_WORD in heard_text:
                    print(f"\\n{LogColors.GREEN}{LogColors.BOLD}[WAKE WORD DETECTED] Wake word '{WAKE_WORD.upper()}' triggered!{LogColors.RESET}")
                    
                    command_part = heard_text.split(WAKE_WORD, 1)[1].strip()
                    
                    if not command_part:
                        assistant.voice.speak("Yes? How can I help you?")
                        command_part = assistant.voice.listen(prompt_text="Listening for command...")

                    if command_part:
                        assistant.process_voice_command(command_part)
                    else:
                        print(f"{LogColors.YELLOW}[SYSTEM] No command provided after wake word.{LogColors.RESET}")

                else:
                    print(f"{LogColors.YELLOW}[SYSTEM] Heard '{heard_text}' (Waiting for wake word '{WAKE_WORD}').{LogColors.RESET}")

            except Exception as loop_err:
                print(f"{LogColors.RED}[LOOP ERROR] Error in main voice loop: {loop_err}. Retrying...{LogColors.RESET}")
                time.sleep(1.0)

    except KeyboardInterrupt:
        print(f"\\n{LogColors.YELLOW}[SYSTEM] Keyboard interrupt received.{LogColors.RESET}")
    finally:
        assistant.stop()
        print(f"{LogColors.GREEN}[SYSTEM] Exited NovaVoice application.{LogColors.RESET}")

if __name__ == "__main__":
    main()`
  },
  {
    path: "NovaVoice/assistant.py",
    filename: "assistant.py",
    language: "python",
    description: "Core NovaVoice assistant class: connects speech, Gemini LLM intent processor, and serial controller.",
    content: `"""
NovaVoice Core Assistant Engine
===============================
Main coordinator class connecting Voice, LLM Intent Processor, and Serial Hardware Controller.
Runs a dedicated background thread to process asynchronous Arduino telemetry events (motion alerts, distance data).
"""

import time
import threading
from typing import Optional

from serial_controller import SerialController
from voice import VoiceEngine
from llm import analyze_command
from config import LogColors

class NovaVoiceAssistant:
    """Core AI Voice Assistant that links speech, AI reasoning, and Arduino UNO hardware control."""

    def __init__(self):
        self.voice = VoiceEngine()
        self.serial_ctrl = SerialController()
        
        # State tracking
        self.latest_distance: int = 0
        self.sentinel_active: bool = False
        self.running: bool = False
        self.listener_thread: Optional[threading.Thread] = None

    def start(self):
        """Initializes hardware connections and starts the background serial monitor thread."""
        print(f"{LogColors.BOLD}{LogColors.GREEN}===================================================={LogColors.RESET}")
        print(f"{LogColors.BOLD}{LogColors.GREEN}       NovaVoice AI Assistant Engine Starting       {LogColors.RESET}")
        print(f"{LogColors.BOLD}{LogColors.GREEN}===================================================={LogColors.RESET}")

        connected = self.serial_ctrl.connect()
        if not connected:
            print(f"{LogColors.YELLOW}[ASSISTANT] Running in Voice-Only / Simulation mode. Connect Arduino USB for serial hardware control.{LogColors.RESET}")

        self.running = True
        
        self.listener_thread = threading.Thread(target=self._background_serial_listener, daemon=True)
        self.listener_thread.start()

        self.voice.speak("Nova Voice Assistant initialized and ready.")

    def _background_serial_listener(self):
        """Background thread continuously listening to messages from Arduino."""
        while self.running:
            if self.serial_ctrl.is_connected:
                msg = self.serial_ctrl.read_message()
                if msg:
                    self._handle_arduino_telemetry(msg)
            else:
                time.sleep(1.0)
            time.sleep(0.05)

    def _handle_arduino_telemetry(self, message: str):
        """Processes incoming serial telemetry events from Arduino."""
        clean_msg = message.strip()
        print(f"{LogColors.CYAN}[ARDUINO RX] <- {clean_msg}{LogColors.RESET}")

        if clean_msg == "OBJECT":
            print(f"{LogColors.RED}[SENTINEL ALERT] Motion detected near sensor!{LogColors.RESET}")
            self.voice.speak("Warning. Motion detected.")
            
        elif clean_msg == "CLEAR":
            print(f"{LogColors.GREEN}[SENTINEL CLEAR] Monitored area is clear.{LogColors.RESET}")
            self.voice.speak("Area secure.")

        elif clean_msg.startswith("DIST:"):
            try:
                dist_val = int(clean_msg.split(":")[1])
                self.latest_distance = dist_val
            except ValueError:
                pass

    def process_voice_command(self, user_text: str):
        """Analyzes command intent with Gemini and executes corresponding Arduino action."""
        if not user_text:
            return

        ai_result = analyze_command(user_text)
        intent = ai_result.get("intent", "GENERAL_CHAT")
        verbal_response = ai_result.get("response", "Command processed.")

        if intent == "OPEN_GATE":
            self.serial_ctrl.send_command("OPEN")
            self.voice.speak("Opening the gate.")

        elif intent == "CLOSE_GATE":
            self.serial_ctrl.send_command("CLOSE")
            self.voice.speak("Closing the gate.")

        elif intent == "ENABLE_SENTINEL":
            self.sentinel_active = True
            self.serial_ctrl.send_command("START")
            self.voice.speak("Sentinel motion mode activated.")

        elif intent == "DISABLE_SENTINEL":
            self.sentinel_active = False
            self.serial_ctrl.send_command("STOP")
            self.voice.speak("Sentinel motion mode disabled.")

        elif intent == "TURN_LED_ON":
            self.serial_ctrl.send_command("LEDON")
            self.voice.speak("Turning on the LED.")

        elif intent == "TURN_LED_OFF":
            self.serial_ctrl.send_command("LEDOFF")
            self.voice.speak("Turning off the LED.")

        elif intent == "STATUS":
            self.serial_ctrl.send_command("STATUS")
            if self.latest_distance > 0:
                msg = f"Current distance is {self.latest_distance} centimeters."
            else:
                msg = verbal_response or "All systems nominal."
            self.voice.speak(msg)

        elif intent == "GENERAL_CHAT":
            self.voice.speak(verbal_response)

        else:
            self.voice.speak(verbal_response)

    def stop(self):
        """Shuts down assistant, stops background thread, and closes serial port."""
        print(f"{LogColors.YELLOW}[ASSISTANT] Shutting down NovaVoice...{LogColors.RESET}")
        self.running = False
        if self.serial_ctrl:
            self.serial_ctrl.disconnect()
        print(f"{LogColors.GREEN}[ASSISTANT] NovaVoice stopped cleanly.{LogColors.RESET}")`
  },
  {
    path: "NovaVoice/voice.py",
    filename: "voice.py",
    language: "python",
    description: "Speech Recognition microphone wrapper & pyttsx3 Text-To-Speech synthesizer.",
    content: `"""
NovaVoice Speech Engine
=======================
Handles Speech Recognition (Microphone Speech-to-Text) and PyTTSx3 Text-to-Speech (TTS) synthesis.
Features robust exception handling for missing mics, timeouts, and background noise adjustment.
"""

import speech_recognition as sr
import pyttsx3
import threading
from typing import Optional

from config import LISTEN_TIMEOUT, PHRASE_TIME_LIMIT, TTS_SPEECH_RATE, TTS_VOLUME, LogColors

class VoiceEngine:
    """Manages audio listening and text-to-speech output for NovaVoice."""

    def __init__(self):
        self.recognizer = sr.Recognizer()
        self.recognizer.energy_threshold = 300
        self.recognizer.dynamic_energy_threshold = True
        
        self.tts_lock = threading.Lock()
        self.tts_engine: Optional[pyttsx3.Engine] = None
        self._init_tts()

    def _init_tts(self):
        """Initializes the pyttsx3 text-to-speech engine."""
        try:
            self.tts_engine = pyttsx3.init()
            self.tts_engine.setProperty('rate', TTS_SPEECH_RATE)
            self.tts_engine.setProperty('volume', TTS_VOLUME)
            
            voices = self.tts_engine.getProperty('voices')
            if voices:
                for voice in voices:
                    if "english" in voice.name.lower() or "zira" in voice.name.lower() or "david" in voice.name.lower():
                        self.tts_engine.setProperty('voice', voice.id)
                        break
        except Exception as e:
            print(f"{LogColors.RED}[VOICE WARN] Could not initialize pyttsx3 engine: {e}{LogColors.RESET}")
            self.tts_engine = None

    def speak(self, text: str):
        """Synthesizes text into spoken speech and prints to console log."""
        if not text:
            return

        print(f"{LogColors.CYAN}[NOVA SPEAKS] 🔊 \\"{text}\\"{LogColors.RESET}")

        with self.tts_lock:
            if self.tts_engine:
                try:
                    self.tts_engine.say(text)
                    self.tts_engine.runAndWait()
                except Exception as e:
                    print(f"{LogColors.RED}[TTS ERROR] Speech synthesis failed: {e}{LogColors.RESET}")
            else:
                self._init_tts()
                if self.tts_engine:
                    try:
                        self.tts_engine.say(text)
                        self.tts_engine.runAndWait()
                    except Exception:
                        pass

    def listen(self, prompt_text: str = "Listening...") -> str:
        """Captures microphone input and converts speech to text using SpeechRecognition."""
        print(f"{LogColors.YELLOW}[MIC] 🎤 {prompt_text}{LogColors.RESET}")

        try:
            with sr.Microphone() as source:
                self.recognizer.adjust_for_ambient_noise(source, duration=0.5)
                
                audio = self.recognizer.listen(
                    source,
                    timeout=LISTEN_TIMEOUT,
                    phrase_time_limit=PHRASE_TIME_LIMIT
                )

                print(f"{LogColors.CYAN}[MIC] Processing speech audio...{LogColors.RESET}")
                recognized = self.recognizer.recognize_google(audio)
                print(f"{LogColors.GREEN}[USER HEARD] 👤 \\"{recognized}\\"{LogColors.RESET}")
                return recognized.strip().lower()

        except sr.WaitTimeoutError:
            print(f"{LogColors.YELLOW}[MIC TIMEOUT] No speech detected within timeout limit.{LogColors.RESET}")
            return ""
        except sr.UnknownValueError:
            print(f"{LogColors.YELLOW}[MIC UNKNOWN] Could not understand speech audio.{LogColors.RESET}")
            return ""
        except sr.RequestError as e:
            print(f"{LogColors.RED}[MIC ERROR] Speech Recognition service connection error: {e}{LogColors.RESET}")
            return ""
        except Exception as e:
            print(f"{LogColors.RED}[MIC ERROR] Microphone error: {e}{LogColors.RESET}")
            return ""`
  },
  {
    path: "NovaVoice/serial_controller.py",
    filename: "serial_controller.py",
    language: "python",
    description: "USB Serial Port Manager for Arduino UNO with auto-detection, reconnection, and non-blocking reads.",
    content: `"""
NovaVoice USB Serial Controller
================================
Handles USB Serial communication with Arduino UNO.
Includes auto COM port detection, graceful auto-reconnect, and error-safe reads/writes.
"""

import time
import threading
from typing import Optional, List, Callable
import serial
import serial.tools.list_ports

from config import SERIAL_BAUD_RATE, DEFAULT_COM_PORT, SERIAL_READ_TIMEOUT, RECONNECT_DELAY_SECONDS, LogColors

class SerialController:
    """Controls communication over serial interface with Arduino UNO hardware."""
    
    def __init__(self, port: str = DEFAULT_COM_PORT, baudrate: int = SERIAL_BAUD_RATE):
        self.port: str = port
        self.baudrate: int = baudrate
        self.ser: Optional[serial.Serial] = None
        self.is_connected: bool = False
        self._lock = threading.Lock()

    def find_arduino_port(self) -> Optional[str]:
        """Automatically scans system serial ports to detect connected Arduino UNO."""
        ports = serial.tools.list_ports.comports()
        print(f"{LogColors.CYAN}[SERIAL] Scanning {len(ports)} available serial ports...{LogColors.RESET}")
        
        for p in ports:
            port_desc = f"{p.device} - {p.description} ({p.hwid})".lower()
            if "arduino" in port_desc or "ch340" in port_desc or "ft232" in port_desc or "usb serial" in port_desc:
                print(f"{LogColors.GREEN}[SERIAL] Auto-detected Arduino at: {p.device}{LogColors.RESET}")
                return p.device

        if ports:
            chosen = ports[0].device
            print(f"{LogColors.YELLOW}[SERIAL] Arduino description not explicitly matched. Trying port: {chosen}{LogColors.RESET}")
            return chosen

        return None

    def connect(self) -> bool:
        """Establishes connection to the Arduino serial port. Returns True if successful."""
        with self._lock:
            if self.is_connected and self.ser and self.ser.is_open:
                return True

            target_port = self.port
            if target_port == "AUTO" or not target_port:
                detected = self.find_arduino_port()
                if not detected:
                    print(f"{LogColors.RED}[SERIAL ERROR] No Arduino USB serial port detected. Running in disconnected mode.{LogColors.RESET}")
                    return False
                target_port = detected

            try:
                print(f"{LogColors.CYAN}[SERIAL] Opening serial connection on {target_port} @ {self.baudrate} baud...{LogColors.RESET}")
                self.ser = serial.Serial(
                    port=target_port,
                    baudrate=self.baudrate,
                    timeout=SERIAL_READ_TIMEOUT
                )
                time.sleep(2)
                self.is_connected = True
                self.port = target_port
                print(f"{LogColors.GREEN}[SERIAL] Connected successfully to Arduino on {target_port}!{LogColors.RESET}")
                return True
            except Exception as e:
                print(f"{LogColors.RED}[SERIAL ERROR] Could not connect to {target_port}: {e}{LogColors.RESET}")
                self.is_connected = False
                self.ser = None
                return False

    def send_command(self, command: str) -> bool:
        """Sends a text command to Arduino over Serial (e.g., 'OPEN', 'CLOSE', 'LEDON', 'LEDOFF', 'START', 'STOP')."""
        with self._lock:
            if not self.is_connected or not self.ser or not self.ser.is_open:
                print(f"{LogColors.YELLOW}[SERIAL WARN] Port not connected. Attempting auto-reconnect...{LogColors.RESET}")
                if not self.reconnect():
                    print(f"{LogColors.RED}[SERIAL ERROR] Command '{command}' dropped - serial offline.{LogColors.RESET}")
                    return False

            try:
                clean_cmd = command.strip() + "\\n"
                self.ser.write(clean_cmd.encode('utf-8'))
                self.ser.flush()
                print(f"{LogColors.GREEN}[SERIAL TX] -> Sent command to Arduino: {command.strip()}{LogColors.RESET}")
                return True
            except Exception as e:
                print(f"{LogColors.RED}[SERIAL ERROR] Failed sending command '{command}': {e}{LogColors.RESET}")
                self.is_connected = False
                return False

    def read_message(self) -> Optional[str]:
        """Reads a line of text sent from Arduino over Serial."""
        if not self.is_connected or not self.ser or not self.ser.is_open:
            return None

        try:
            if self.ser.in_waiting > 0:
                line = self.ser.readline().decode('utf-8', errors='ignore').strip()
                if line:
                    return line
        except Exception as e:
            print(f"{LogColors.RED}[SERIAL ERROR] Error reading serial stream: {e}{LogColors.RESET}")
            self.is_connected = False

        return None

    def reconnect(self) -> bool:
        """Attempts to reconnect to Arduino cleanly."""
        print(f"{LogColors.YELLOW}[SERIAL] Attempting reconnection in {RECONNECT_DELAY_SECONDS} seconds...{LogColors.RESET}")
        self.disconnect()
        time.sleep(RECONNECT_DELAY_SECONDS)
        return self.connect()

    def disconnect(self):
        """Safely closes serial connection."""
        with self._lock:
            if self.ser and self.ser.is_open:
                try:
                    self.ser.close()
                    print(f"{LogColors.CYAN}[SERIAL] Disconnected serial port.{LogColors.RESET}")
                except Exception as e:
                    print(f"{LogColors.RED}[SERIAL ERROR] Exception during disconnect: {e}{LogColors.RESET}")
            self.is_connected = False
            self.ser = None`
  },
  {
    path: "NovaVoice/llm.py",
    filename: "llm.py",
    language: "python",
    description: "Gemini AI LLM Intent Parser: maps spoken text into structured JSON intent and response.",
    content: `"""
NovaVoice LLM Processor
======================
Uses Gemini Generative AI to map user natural language speech into structured hardware intents.
Returns structured JSON with intent and verbal response.
Includes heuristic fallback logic to ensure continuous offline operation.
"""

import json
import re
from typing import Dict, Any
import google.generativeai as genai

from config import GEMINI_API_KEY, GEMINI_MODEL_NAME, INTENTS, LogColors

if GEMINI_API_KEY and GEMINI_API_KEY != "your_gemini_api_key_here":
    try:
        genai.configure(api_key=GEMINI_API_KEY)
    except Exception as e:
        print(f"{LogColors.RED}[LLM WARN] Failed to configure Gemini API key: {e}{LogColors.RESET}")

SYSTEM_INSTRUCTION = """You are NovaVoice, an intelligent voice assistant controlling an Arduino-powered smart home setup with a servo gate, an ultrasonic sentinel sensor, and an LED.

Your task is to analyze the user's spoken command and decide the intent.

Allowed intents:
1. OPEN_GATE - Open or lift the entrance gate / servo motor.
2. CLOSE_GATE - Close or lower the gate / servo motor.
3. ENABLE_SENTINEL - Activate motion detection / ultrasonic sentinel mode.
4. DISABLE_SENTINEL - Deactivate or stop motion monitoring / sentinel.
5. TURN_LED_ON - Turn on the system light / LED.
6. TURN_LED_OFF - Turn off the system light / LED.
7. STATUS - Inquire about distance, sensor reading, or system state.
8. GENERAL_CHAT - Casual greeting, question, or conversation not mapping directly to hardware actions.

CRITICAL REQUIREMENT: You MUST reply ONLY with a valid JSON object matching this schema:
{
  "intent": "<INTENT_NAME>",
  "response": "<Spoken confirmation or chat answer>"
}
"""

def analyze_command(user_text: str) -> Dict[str, Any]:
    """Sends user text to Gemini AI to determine intent and spoken response. Returns dictionary with 'intent' and 'response'."""
    if not user_text or not user_text.strip():
        return {
            "intent": "GENERAL_CHAT",
            "response": "I didn't hear anything. How can I help you?"
        }

    print(f"{LogColors.BLUE}[AI PROMPT] Analyzing command with Gemini: \\"{user_text}\\"{LogColors.RESET}")

    if GEMINI_API_KEY and GEMINI_API_KEY != "your_gemini_api_key_here":
        try:
            model = genai.GenerativeModel(
                model_name=GEMINI_MODEL_NAME,
                system_instruction=SYSTEM_INSTRUCTION,
                generation_config={"temperature": 0.2, "response_mime_type": "application/json"}
            )
            response = model.generate_content(user_text)
            
            if response and response.text:
                raw_json = response.text.strip()
                cleaned_json = raw_json[raw_json.find('{'):raw_json.rfind('}')+1]
                data = json.loads(cleaned_json)
                
                intent = data.get("intent", "GENERAL_CHAT")
                spoken_response = data.get("response", "Command processed.")
                
                if intent in INTENTS:
                    print(f"{LogColors.BLUE}[AI INTENT] Intent: {intent} | Response: \\"{spoken_response}\\"{LogColors.RESET}")
                    return {"intent": intent, "response": spoken_response}
        except Exception as e:
            print(f"{LogColors.RED}[LLM ERROR] Gemini API call failed ({e}). Switching to offline heuristic intent parser.{LogColors.RESET}")

    text_lower = user_text.lower()
    
    if any(k in text_lower for k in ["open gate", "open door", "raise gate", "lift gate"]):
        return {"intent": "OPEN_GATE", "response": "Opening the gate."}
    elif any(k in text_lower for k in ["close gate", "close door", "lower gate", "shut gate"]):
        return {"intent": "CLOSE_GATE", "response": "Closing the gate."}
    elif any(k in text_lower for k in ["enable sentinel", "start sentinel", "activate sentinel", "enable motion", "watch area"]):
        return {"intent": "ENABLE_SENTINEL", "response": "Sentinel motion mode activated."}
    elif any(k in text_lower for k in ["disable sentinel", "stop sentinel", "deactivate sentinel", "stop motion"]):
        return {"intent": "DISABLE_SENTINEL", "response": "Sentinel motion mode disabled."}
    elif any(k in text_lower for k in ["turn on led", "led on", "turn on light", "light on", "turn on the light"]):
        return {"intent": "TURN_LED_ON", "response": "Turning on the LED."}
    elif any(k in text_lower for k in ["turn off led", "led off", "turn off light", "light off", "turn off the light"]):
        return {"intent": "TURN_LED_OFF", "response": "Turning off the LED."}
    elif any(k in text_lower for k in ["status", "distance", "check distance", "sensor", "how far"]):
        return {"intent": "STATUS", "response": "Checking current sensor status."}
    else:
        return {
            "intent": "GENERAL_CHAT",
            "response": f"I heard '{user_text}'. NovaVoice is online and ready for hardware commands!"
        }`
  },
  {
    path: "NovaVoice/config.py",
    filename: "config.py",
    language: "python",
    description: "System constants, wake words, TTS parameters, serial baudrate, and ANSI color formatting.",
    content: `"""
NovaVoice Configuration Settings
================================
Contains default hardware ports, voice engine configs, wake words, and Gemini AI parameters.
"""

import os
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")

WAKE_WORD = os.getenv("WAKE_WORD", "nova").lower()
TTS_SPEECH_RATE = int(os.getenv("TTS_SPEECH_RATE", "170"))
TTS_VOLUME = float(os.getenv("TTS_VOLUME", "1.0"))
LISTEN_TIMEOUT = int(os.getenv("LISTEN_TIMEOUT", "5"))
PHRASE_TIME_LIMIT = int(os.getenv("PHRASE_TIME_LIMIT", "8"))

SERIAL_BAUD_RATE = int(os.getenv("SERIAL_BAUD_RATE", "9600"))
DEFAULT_COM_PORT = os.getenv("DEFAULT_COM_PORT", "AUTO")
SERIAL_READ_TIMEOUT = float(os.getenv("SERIAL_READ_TIMEOUT", "0.5"))
RECONNECT_DELAY_SECONDS = int(os.getenv("RECONNECT_DELAY", "3"))

SENTINEL_ALERT_DISTANCE_CM = 15

INTENTS = [
    "OPEN_GATE",
    "CLOSE_GATE",
    "ENABLE_SENTINEL",
    "DISABLE_SENTINEL",
    "TURN_LED_ON",
    "TURN_LED_OFF",
    "STATUS",
    "GENERAL_CHAT"
]

class LogColors:
    GREEN = "\\033[92m"
    YELLOW = "\\033[93m"
    BLUE = "\\033[94m"
    RED = "\\033[91m"
    CYAN = "\\033[96m"
    BOLD = "\\033[1m"
    RESET = "\\033[0m"`
  },
  {
    path: "NovaVoice/arduino/NovaVoice_Arduino.ino",
    filename: "NovaVoice_Arduino.ino",
    language: "cpp",
    description: "Arduino UNO Firmware controlling HC-SR04 ultrasonic sensor (TRIG=D6, ECHO=D7), SG90 servo gate (D9), and LED (D13).",
    content: `/*
  NovaVoice Arduino UNO Firmware
  ===============================
  Hardware:
    HC-SR04 Ultrasonic Distance Sensor: TRIG = Pin 6, ECHO = Pin 7
    SG90 Servo Motor (Gate):           Signal = Pin 9
    LED Sentinel Indicator:            Pin 13

  Protocol (Receive Commands):
    OPEN   - Opens gate servo to 90°
    CLOSE  - Closes gate servo to 0°
    LEDON  - Turns LED ON
    LEDOFF - Turns LED OFF
    START  - Enables ultrasonic sentinel monitoring mode
    STOP   - Disables ultrasonic sentinel monitoring mode

  Protocol (Transmit Telemetry):
    OBJECT          - Transmitted ONCE when object comes within 20 cm
    CLEAR           - Transmitted ONCE when object leaves (> 20 cm)
    DIST:<distance> - Transmitted every 500 ms while monitoring is enabled
*/

#include <Servo.h>

// Hardware Pin Definitions
const int TRIG_PIN = 6;
const int ECHO_PIN = 7;
const int SERVO_PIN = 9;
const int LED_PIN = 13;

// Servo Position Constants
const int SERVO_CLOSED_POS = 0;
const int SERVO_OPEN_POS = 90;

// Sentinel Object Detection Threshold
const int DETECTION_THRESHOLD_CM = 20;

// Global Hardware & State Variables
Servo gateServo;
bool monitoringEnabled = false;
bool objectDetectedState = false;
bool manualLedState = false;

// Timing Variables for Non-blocking Execution
unsigned long lastDistanceMeasureTime = 0;
unsigned long lastDistanceReportTime = 0;
const unsigned long DISTANCE_MEASURE_INTERVAL = 60; // Measure distance every 60 ms
const unsigned long DISTANCE_REPORT_INTERVAL = 500;  // Transmit DIST:<d> every 500 ms

long currentDistanceCM = 999;

void setup() {
  Serial.begin(9600);

  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);

  digitalWrite(TRIG_PIN, LOW);
  digitalWrite(LED_PIN, LOW);

  gateServo.attach(SERVO_PIN);
  gateServo.write(SERVO_CLOSED_POS);

  Serial.println("ARDUINO_READY");
}

// Non-blocking distance calculation using HC-SR04
long measureDistanceCM() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  // pulseIn with 25000us timeout (~400cm max range)
  long duration = pulseIn(ECHO_PIN, HIGH, 25000);
  if (duration == 0) {
    return 999; // Out of range or no echo
  }
  return duration * 0.034 / 2;
}

// Process Serial Commands Received from NovaVoice Python
void processCommand(String cmd) {
  cmd.trim();
  cmd.toUpperCase();

  if (cmd == "OPEN") {
    gateServo.write(SERVO_OPEN_POS);
  } 
  else if (cmd == "CLOSE") {
    gateServo.write(SERVO_CLOSED_POS);
  } 
  else if (cmd == "LEDON") {
    manualLedState = true;
    digitalWrite(LED_PIN, HIGH);
  } 
  else if (cmd == "LEDOFF") {
    manualLedState = false;
    digitalWrite(LED_PIN, LOW);
  } 
  else if (cmd == "START") {
    monitoringEnabled = true;
    lastDistanceReportTime = millis();
  } 
  else if (cmd == "STOP") {
    monitoringEnabled = false;
    if (objectDetectedState) {
      objectDetectedState = false;
      digitalWrite(LED_PIN, manualLedState ? HIGH : LOW);
      Serial.println("CLEAR");
    }
  }
}

void loop() {
  // Read Serial Commands without blocking
  if (Serial.available() > 0) {
    String inputString = Serial.readStringUntil('\\n');
    processCommand(inputString);
  }

  // Continuous monitoring if enabled
  if (monitoringEnabled) {
    unsigned long currentMillis = millis();

    // Measure distance at regular non-blocking intervals
    if (currentMillis - lastDistanceMeasureTime >= DISTANCE_MEASURE_INTERVAL) {
      lastDistanceMeasureTime = currentMillis;
      currentDistanceCM = measureDistanceCM();

      // Check object detection within 20 cm
      bool isNear = (currentDistanceCM > 0 && currentDistanceCM <= DETECTION_THRESHOLD_CM);

      if (isNear && !objectDetectedState) {
        objectDetectedState = true;
        digitalWrite(LED_PIN, HIGH);
        Serial.println("OBJECT");
      } 
      else if (!isNear && objectDetectedState) {
        objectDetectedState = false;
        digitalWrite(LED_PIN, manualLedState ? HIGH : LOW);
        Serial.println("CLEAR");
      }
    }

    // Transmit distance every 500 ms
    if (currentMillis - lastDistanceReportTime >= DISTANCE_REPORT_INTERVAL) {
      lastDistanceReportTime = currentMillis;
      Serial.print("DIST:");
      Serial.println(currentDistanceCM);
    }
  }
}`
  },
  {
    path: "NovaVoice/requirements.txt",
    filename: "requirements.txt",
    language: "text",
    description: "Python package dependencies.",
    content: `SpeechRecognition>=3.10.0
PyAudio>=0.2.14
pyttsx3>=2.90
google-generativeai>=0.8.0
pyserial>=3.5
python-dotenv>=1.0.1
colorama>=0.4.6`
  },
  {
    path: "NovaVoice/.env",
    filename: ".env",
    language: "text",
    description: "Environment variables and API configuration.",
    content: `# NovaVoice Environment Configuration
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-1.5-flash
DEFAULT_COM_PORT=AUTO
WAKE_WORD=nova
TTS_SPEECH_RATE=170
TTS_VOLUME=1.0
LISTEN_TIMEOUT=5
PHRASE_TIME_LIMIT=8
SERIAL_BAUD_RATE=9600`
  },
  {
    path: "NovaVoice/README.md",
    filename: "README.md",
    language: "markdown",
    description: "Comprehensive documentation, hardware pinout diagram, setup guide, and hackathon presentation pitch.",
    content: `# 🎙️ NovaVoice — AI Voice Assistant & Arduino Hardware Controller

NovaVoice is a complete, production-ready intelligent desktop voice assistant that acts as an AI brain, communicating with an **Arduino UNO** over USB Serial to control hardware components in real-time.

---

## 🛠️ Hardware Requirements
1. **Arduino UNO** (or compatible board)
2. **HC-SR04 Ultrasonic Distance Sensor** (Trig=D6, Echo=D7)
3. **SG90 Micro Servo Motor** (Signal=D9)
4. **LED Indicator & 220Ω Resistor** (Anode=D13)
5. **USB-A to USB-B Serial Cable**

---

## 🔌 Hardware Wiring Diagram

| Arduino UNO Pin | Hardware Device Pin | Notes |
| :--- | :--- | :--- |
| **Pin 6** | HC-SR04 \`Trig\` | Ultrasonic Trigger pulse |
| **Pin 7** | HC-SR04 \`Echo\` | Ultrasonic Echo pulse |
| **Pin 9** | SG90 Servo \`Signal\` | Orange/Yellow PWM wire (0°-90°) |
| **Pin 13** | LED \`Anode (+)\` | Long leg via 220Ω resistor |
| **5V** | HC-SR04 \`VCC\` & Servo \`VCC\` | 5V Power line |
| **GND** | HC-SR04 \`GND\`, Servo \`GND\`, LED \`Cathode (-)\` | Common ground bus |

---

## 🚀 Serial Communication Protocol

### Commands Received by Arduino:
- **OPEN** - Rotates Servo to 90°
- **CLOSE** - Rotates Servo to 0°
- **LEDON** - Turns LED ON
- **LEDOFF** - Turns LED OFF
- **START** - Starts non-blocking monitoring
- **STOP** - Stops monitoring

### Telemetry Transmitted by Arduino:
- **OBJECT** - Sent once when object <= 20 cm
- **CLEAR** - Sent once when object leaves (> 20 cm)
- **DIST:<distance>** - Transmitted every 500 ms while monitoring

---

## 🚀 Quick Start & Installation

\`\`\`bash
cd NovaVoice
pip install -r requirements.txt
python main.py
\`\`\`
`
  }
];
