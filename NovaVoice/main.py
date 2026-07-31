"""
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
     _  _                  __   _____ _____ _____ _____ 
    | \| |___ _ ____ _ \ \ / / _ \_   _/  ___|  ___|
    | .` / _ \ ' \/ _` | \ V / (_) || | \ `--.| |__  
    |_|\_\___/_|_|_|\__,_|  \_/ \___/ |_|  `\__/|____| 
                                                        
               AI VOICE ASSISTANT & ARDUINO CONTROLLER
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
    
    # Instantiate NovaVoice core assistant
    assistant = NovaVoiceAssistant()
    assistant.start()

    print(f"\n{LogColors.GREEN}[SYSTEM READY] Say '{WAKE_WORD.upper()}' to activate NovaVoice... (Press Ctrl+C to quit){LogColors.RESET}\n")

    try:
        while True:
            try:
                # 1. Listen for initial input or wake word
                heard_text = assistant.voice.listen(prompt_text=f"Listening for wake word ('{WAKE_WORD}')...")
                
                if not heard_text:
                    time.sleep(0.1)
                    continue

                # 2. Check wake word activation
                if WAKE_WORD in heard_text:
                    print(f"\n{LogColors.GREEN}{LogColors.BOLD}[WAKE WORD DETECTED] Wake word '{WAKE_WORD.upper()}' triggered!{LogColors.RESET}")
                    
                    # Extract command after wake word if spoken in same sentence
                    command_part = heard_text.split(WAKE_WORD, 1)[1].strip()
                    
                    if not command_part:
                        assistant.voice.speak("Yes? How can I help you?")
                        command_part = assistant.voice.listen(prompt_text="Listening for command...")

                    if command_part:
                        # 3. Analyze intent & execute hardware action
                        assistant.process_voice_command(command_part)
                    else:
                        print(f"{LogColors.YELLOW}[SYSTEM] No command provided after wake word.{LogColors.RESET}")

                else:
                    print(f"{LogColors.YELLOW}[SYSTEM] Heard '{heard_text}' (Waiting for wake word '{WAKE_WORD}').{LogColors.RESET}")

            except Exception as loop_err:
                print(f"{LogColors.RED}[LOOP ERROR] Error in main voice loop: {loop_err}. Retrying...{LogColors.RESET}")
                time.sleep(1.0)

    except KeyboardInterrupt:
        print(f"\n{LogColors.YELLOW}[SYSTEM] Keyboard interrupt received.{LogColors.RESET}")
    finally:
        assistant.stop()
        print(f"{LogColors.GREEN}[SYSTEM] Exited NovaVoice application.{LogColors.RESET}")

if __name__ == "__main__":
    main()
