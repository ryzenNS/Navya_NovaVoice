"""
NovaVoice Configuration Settings
================================
Contains default hardware ports, voice engine configs, wake words, and Gemini AI parameters.
"""

import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Gemini AI Credentials
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")

# Voice Assistant Configurations
WAKE_WORD = os.getenv("WAKE_WORD", "nova").lower()
TTS_SPEECH_RATE = int(os.getenv("TTS_SPEECH_RATE", "170"))
TTS_VOLUME = float(os.getenv("TTS_VOLUME", "1.0"))
LISTEN_TIMEOUT = int(os.getenv("LISTEN_TIMEOUT", "5"))
PHRASE_TIME_LIMIT = int(os.getenv("PHRASE_TIME_LIMIT", "8"))

# Arduino Serial Settings
SERIAL_BAUD_RATE = int(os.getenv("SERIAL_BAUD_RATE", "9600"))
DEFAULT_COM_PORT = os.getenv("DEFAULT_COM_PORT", "AUTO")
SERIAL_READ_TIMEOUT = float(os.getenv("SERIAL_READ_TIMEOUT", "0.5"))
RECONNECT_DELAY_SECONDS = int(os.getenv("RECONNECT_DELAY", "3"))

# Sentinel Hardware Thresholds
SENTINEL_ALERT_DISTANCE_CM = 15

# Supported Intent Types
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

# ANSI Console Colors
class LogColors:
    GREEN = "\033[92m"
    YELLOW = "\033[93m"
    BLUE = "\033[94m"
    RED = "\033[91m"
    CYAN = "\033[96m"
    BOLD = "\033[1m"
    RESET = "\033[0m"
