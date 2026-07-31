# 🎙️ NovaVoice — AI Voice Assistant & Arduino Hardware Controller

NovaVoice is a complete, production-ready intelligent desktop voice assistant that acts as an AI brain, communicating with an **Arduino UNO** over USB Serial to control hardware components in real-time.

---

## 📐 Architecture Overview

```
 ┌─────────────────┐       Speech      ┌──────────────────────────┐
 │   User Voice    │ ────────────────> │      voice.py (STT)      │
 └─────────────────┘                   └────────────┬─────────────┘
                                                    │ Text Prompt
                                                    ▼
 ┌─────────────────┐    USB Serial     ┌──────────────────────────┐
 │   Arduino UNO   │ <───────────────> │      llm.py (Gemini)     │
 └────────┬────────┘    Commands &     └──────────────────────────┘
          │             Telemetry                   │
          ├── SG90 Servo Gate                       ▼
          ├── HC-SR04 Ultrasonic Sensor  ┌──────────────────────────┐
          └── LED Indicator Status       │   assistant.py & Main    │
                                         └──────────────────────────┘
```

---

## 🛠️ Hardware Requirements

1. **Arduino UNO** (or compatible board like Nano / Mega / CH340)
2. **HC-SR04 Ultrasonic Distance Sensor**
3. **SG90 Micro Servo Motor**
4. **LED Indicator & 220Ω Resistor**
5. **USB-A to USB-B Serial Cable**
6. **Breadboard & Jumper Wires**

---

## 🔌 Hardware Wiring Diagram

| Arduino UNO Pin | Hardware Device Pin | Notes |
| :--- | :--- | :--- |
| **Pin 9** | HC-SR04 `Trig` | Trigger pulse |
| **Pin 8** | HC-SR04 `Echo` | Echo pulse |
| **Pin 10** | SG90 Servo `Signal` | Orange/Yellow PWM wire |
| **Pin 13** | LED `Anode (+)` | Long leg via 220Ω resistor |
| **5V** | HC-SR04 `VCC` & Servo `VCC` | Power line |
| **GND** | HC-SR04 `GND`, Servo `GND`, LED `Cathode (-)` | Common ground |

---

## ⚡ Software Prerequisites

- **Python 3.10+ or 3.12**
- **Arduino IDE** (or CLI) to compile and flash `.ino` sketch
- **Gemini API Key** (Google AI Studio)

---

## 🚀 Quick Start & Installation

### 1. Flash Arduino Sketch
1. Open `NovaVoice/arduino/NovaVoice_Arduino.ino` in Arduino IDE.
2. Select **Board: Arduino Uno** and your Serial Port (`COMx` or `/dev/ttyACM0`).
3. Click **Upload** (Ctrl + U).

### 2. Setup Python Environment
```bash
# Navigate to NovaVoice directory
cd NovaVoice

# Create virtual environment (optional but recommended)
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Configure Credentials
Copy `.env` and set your Google Gemini API key:
```env
GEMINI_API_KEY="AIzaSyYourActualGeminiApiKey"
DEFAULT_COM_PORT="AUTO"
WAKE_WORD="nova"
```

### 4. Run NovaVoice
```bash
python main.py
```

---

## 📡 Arduino USB Serial Protocol

Python and Arduino communicate using ASCII commands terminated by `\n` at **9600 Baud**:

### Commands Sent from Python to Arduino:
- `OPEN` -> Moves SG90 Servo to 90° (Opens gate)
- `CLOSE` -> Moves SG90 Servo to 0° (Closes gate)
- `LEDON` -> Drives Pin 13 HIGH (Turns on LED)
- `LEDOFF` -> Drives Pin 13 LOW (Turns off LED)
- `START` -> Activates Ultrasonic Sentinel continuous monitoring
- `STOP` -> Deactivates Ultrasonic Sentinel monitoring
- `STATUS` -> Triggers distance measurement ping

### Messages Returned from Arduino to Python:
- `OBJECT` -> Motion detected within 15 cm threshold
- `CLEAR` -> Distance returned above 15 cm threshold
- `DIST:<value>` -> Distance telemetry (e.g. `DIST:18`)
- `ACK:<command>` -> Command acknowledgment string

---

## 🎤 Spoken Voice Intent Examples

Say **"Nova"** to wake the assistant, followed by any phrase:

| Spoken Voice Command | Intent Identified | Action Executed |
| :--- | :--- | :--- |
| *"Nova open the gate"* | `OPEN_GATE` | Sends `OPEN` to Arduino, Servo rotates to 90° |
| *"Nova close the door"* | `CLOSE_GATE` | Sends `CLOSE` to Arduino, Servo rotates to 0° |
| *"Nova enable sentinel mode"* | `ENABLE_SENTINEL` | Sends `START` to Arduino, background thread listens for motion |
| *"Nova turn on the light"* | `TURN_LED_ON` | Sends `LEDON` to Arduino, LED illuminates |
| *"Nova how far is the nearest object?"* | `STATUS` | Queries sensor, Nova speaks: *"Current distance is 15 cm."* |
| *"Nova what is your purpose?"* | `GENERAL_CHAT` | Gemini generates intelligent conversational voice reply |

---

## 🎯 Hackathon Demonstration Script

1. **Wake Activation:** Speak *"Nova, turn on the security light."* -> Observe LED turning on instantly.
2. **Servo Gate:** Speak *"Nova, open the entrance gate."* -> Observe SG90 servo rotating 90 degrees.
3. **Motion Sentinel Alert:** Speak *"Nova, enable sentinel mode."* -> Wave hand within 15 cm of HC-SR04 -> Nova automatically speaks: *"Warning. Motion detected."*
4. **Range Query:** Speak *"Nova, check distance sensor."* -> Nova reads serial telemetry and speaks: *"Current distance is 12 centimeters."*
