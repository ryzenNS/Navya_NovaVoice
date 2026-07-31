"""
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

# Initialize Google Generative AI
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

Examples:
Input: "Nova, open the main gate"
Output: {"intent": "OPEN_GATE", "response": "Opening the gate now."}

Input: "Turn on the security light"
Output: {"intent": "TURN_LED_ON", "response": "Turning on the LED indicator."}

Input: "How far is the nearest object?"
Output: {"intent": "STATUS", "response": "Checking current distance sensor status."}

Input: "What's the weather like today?"
Output: {"intent": "GENERAL_CHAT", "response": "I am connected to your Arduino system! I don't have weather sensors, but all hardware modules are operational."}
"""

def analyze_command(user_text: str) -> Dict[str, Any]:
    """Sends user text to Gemini AI to determine intent and spoken response. Returns dictionary with 'intent' and 'response'."""
    if not user_text or not user_text.strip():
        return {
            "intent": "GENERAL_CHAT",
            "response": "I didn't hear anything. How can I help you?"
        }

    print(f"{LogColors.BLUE}[AI PROMPT] Analyzing command with Gemini: \"{user_text}\"{LogColors.RESET}")

    # 1. Try Gemini API if API key is configured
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
                # Clean up markdown JSON code blocks if generated
                cleaned_json = re.sub(r"^```json\s*|\s*```$", "", raw_json, flags=re.MULTILINE).strip()
                data = json.loads(cleaned_json)
                
                intent = data.get("intent", "GENERAL_CHAT")
                spoken_response = data.get("response", "Command processed.")
                
                if intent in INTENTS:
                    print(f"{LogColors.BLUE}[AI INTENT] Intent: {intent} | Response: \"{spoken_response}\"{LogColors.RESET}")
                    return {"intent": intent, "response": spoken_response}
        except Exception as e:
            print(f"{LogColors.RED}[LLM ERROR] Gemini API call failed ({e}). Switching to offline heuristic intent parser.{LogColors.RESET}")

    # 2. Offline Fallback Heuristic Rule Engine (never crashes if offline or key missing)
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
        }
