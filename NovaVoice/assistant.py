"""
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

        # Attempt initial Arduino connection
        connected = self.serial_ctrl.connect()
        if not connected:
            print(f"{LogColors.YELLOW}[ASSISTANT] Running in Voice-Only / Simulation mode. Connect Arduino USB for serial hardware control.{LogColors.RESET}")

        self.running = True
        
        # Start background thread to listen for continuous Arduino serial messages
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

        # 1. Ask Gemini LLM for intent analysis
        ai_result = analyze_command(user_text)
        intent = ai_result.get("intent", "GENERAL_CHAT")
        verbal_response = ai_result.get("response", "Command processed.")

        # 2. Execute Hardware Action based on Intent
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
            # Send STATUS ping to Arduino if connected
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
        print(f"{LogColors.GREEN}[ASSISTANT] NovaVoice stopped cleanly.{LogColors.RESET}")
