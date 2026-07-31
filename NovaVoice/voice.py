"""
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
            
            # Select default English voice if available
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

        print(f"{LogColors.CYAN}[NOVA SPEAKS] 🔊 \"{text}\"{LogColors.RESET}")

        with self.tts_lock:
            if self.tts_engine:
                try:
                    self.tts_engine.say(text)
                    self.tts_engine.runAndWait()
                except Exception as e:
                    print(f"{LogColors.RED}[TTS ERROR] Speech synthesis failed: {e}{LogColors.RESET}")
            else:
                # Re-try initializing TTS engine if it failed previously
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
                # Calibrate for background ambient noise
                self.recognizer.adjust_for_ambient_noise(source, duration=0.5)
                
                audio = self.recognizer.listen(
                    source,
                    timeout=LISTEN_TIMEOUT,
                    phrase_time_limit=PHRASE_TIME_LIMIT
                )

                print(f"{LogColors.CYAN}[MIC] Processing speech audio...{LogColors.RESET}")
                recognized = self.recognizer.recognize_google(audio)
                print(f"{LogColors.GREEN}[USER HEARD] 👤 \"{recognized}\"{LogColors.RESET}")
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
            return ""
