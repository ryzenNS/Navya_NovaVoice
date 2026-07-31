export type IntentType = 
  | "OPEN_GATE" 
  | "CLOSE_GATE" 
  | "ENABLE_SENTINEL" 
  | "DISABLE_SENTINEL" 
  | "TURN_LED_ON" 
  | "TURN_LED_OFF" 
  | "STATUS" 
  | "GENERAL_CHAT";

export interface SerialLogItem {
  id: string;
  timestamp: string;
  direction: "TX" | "RX" | "SYS" | "ERR";
  message: string;
  type: "command" | "telemetry" | "ai" | "info" | "error";
}

export interface HardwareState {
  servoAngle: number; // 0 = closed, 90 = open
  gateStatus: "CLOSED" | "OPENING" | "OPEN" | "CLOSING";
  ledState: boolean;
  sentinelActive: boolean;
  ultrasonicDistance: number; // cm
  objectDetected: boolean;
  comPort: string;
  baudRate: number;
  isConnected: boolean;
}

export interface ConversationMessage {
  id: string;
  sender: "user" | "nova";
  text: string;
  timestamp: string;
  intent?: IntentType;
}

export interface CodeFile {
  path: string;
  filename: string;
  language: string;
  description: string;
  content: string;
}

