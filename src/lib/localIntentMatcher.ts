import { IntentType } from "../types";

export interface LocalMatchResult {
  intent: IntentType;
  response: string;
  serialCommand: string;
}

/**
 * Helper to explicitly clear UI error/quota state whenever a local or voice command executes.
 */
export function clearUIErrorState(setErrorCallback?: ((val: string | null) => void) | null) {
  if (setErrorCallback) {
    setErrorCallback(null);
  }
}

/**
 * Checks if transcribed audio text is noise, empty, unintelligible, or too short (<3 chars).
 */
export function isInvalidAudioText(rawText: string): boolean {
  if (!rawText) return true;
  const clean = rawText.trim().toLowerCase();
  if (clean.length === 0) return true;
  
  if (
    clean.includes("[unintelligible]") ||
    clean.includes("[blank_audio]") ||
    clean.includes("[music]") ||
    clean.includes("[applause]") ||
    clean.includes("[noise]") ||
    clean.includes("[silence]") ||
    clean.includes("[cough]") ||
    clean.includes("unintelligible") ||
    clean.includes("blank_audio") ||
    clean === "thank you." ||
    clean === "thank you" ||
    clean === "subtitles" ||
    clean === "amara.org"
  ) {
    return true;
  }
  return false;
}

/**
 * Perform ultra-fast local regex intent matching without calling external LLM APIs.
 * Guarantees zero-latency Arduino command dispatch for commands containing keywords:
 * 'open', 'gate', 'close', 'light', 'led', 'status', 'sentinel', 'stop', 'on', 'off'.
 */
export function matchLocalIntent(rawText: string, distance?: number): LocalMatchResult | null {
  if (!rawText) return null;
  const text = rawText.trim().toLowerCase();

  // 1. CLOSE_GATE (Prioritize close if close/shut/lock/lower present with or without gate)
  if (
    /\b(close|shut|lock|lower)\b/i.test(text) ||
    (text.includes("gate") && (text.includes("close") || text.includes("lock") || text.includes("shut")))
  ) {
    return {
      intent: "CLOSE_GATE",
      response: "Closing the gate barrier.",
      serialCommand: "CLOSE"
    };
  }

  // 2. OPEN_GATE (Matches 'open', 'gate', 'door', 'barrier', 'entrance', 'unlock', 'lift')
  if (
    /\b(open|raise|lift|unlock)\b/i.test(text) ||
    /\b(gate|door|barrier|entrance)\b/i.test(text)
  ) {
    return {
      intent: "OPEN_GATE",
      response: "Opening the gate barrier.",
      serialCommand: "OPEN"
    };
  }

  // 3. TURN_LED_OFF (Prioritize TURN OFF if 'off' or 'disable' or 'extinguish' present with 'light'/'led')
  if (
    (/\b(light|led|lamp|indicator)\b/i.test(text) && /\b(off|disable|extinguish)\b/i.test(text)) ||
    /\b(turn\s*off|switch\s*off|led\s*off|light\s*off)\b/i.test(text)
  ) {
    return {
      intent: "TURN_LED_OFF",
      response: "Turning off the LED light.",
      serialCommand: "LEDOFF"
    };
  }

  // 4. TURN_LED_ON (Matches 'light', 'led', 'lamp', 'illuminate', 'on')
  if (
    /\b(light|led|lamp|indicator|illuminate)\b/i.test(text) ||
    /\b(turn\s*on|switch\s*on|led\s*on|light\s*on)\b/i.test(text)
  ) {
    return {
      intent: "TURN_LED_ON",
      response: "Illuminating the LED light.",
      serialCommand: "LEDON"
    };
  }

  // 5. DISABLE_SENTINEL (Matches 'sentinel', 'security', 'alarm', 'motion' + 'off'/'stop'/'disable')
  if (
    /\b(sentinel|security|alarm|motion)\b/i.test(text) && /\b(off|disable|stop|deactivate)\b/i.test(text)
  ) {
    return {
      intent: "DISABLE_SENTINEL",
      response: "Sentinel security mode deactivated.",
      serialCommand: "STOP"
    };
  }

  // 6. ENABLE_SENTINEL (Matches 'sentinel', 'security', 'alarm', 'motion')
  if (
    /\b(sentinel|security|alarm|motion)\b/i.test(text)
  ) {
    return {
      intent: "ENABLE_SENTINEL",
      response: "Sentinel security mode activated.",
      serialCommand: "START"
    };
  }

  // 7. STATUS (Matches 'status', 'check', 'report', 'reading', 'distance', 'range')
  if (
    /\b(status|check|report|reading|distance|range|state)\b/i.test(text)
  ) {
    const distStr = distance !== undefined ? `${distance}cm` : "normal range";
    return {
      intent: "STATUS",
      response: `System online. Ultrasonic range: ${distStr}.`,
      serialCommand: "STATUS"
    };
  }

  // 8. EMERGENCY_STOP (Matches 'stop', 'emergency', 'halt')
  if (
    /\b(stop|emergency|estop|halt)\b/i.test(text)
  ) {
    return {
      intent: "DISABLE_SENTINEL",
      response: "Emergency stop engaged. Halting hardware operations.",
      serialCommand: "STOP"
    };
  }

  return null;
}
