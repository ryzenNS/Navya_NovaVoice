/**
 * NovaVoice - AI Voice Assistant & Arduino UNO Hardware Dashboard
 * ===============================================================
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Header } from "./components/Header";
import { VirtualArduino } from "./components/VirtualArduino";
import { VoiceConsole } from "./components/VoiceConsole";
import { SerialTerminal } from "./components/SerialTerminal";
import { CodeWorkspace } from "./components/CodeWorkspace";
import { WiringModal } from "./components/WiringModal";
import { HardwareState, IntentType, SerialLogItem, ConversationMessage } from "./types";
import { matchLocalIntent, isInvalidAudioText } from "./lib/localIntentMatcher";
import { Cpu, Terminal, Shield, Zap, Sparkles, CheckCircle2, Play, Info } from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState<"simulator" | "terminal" | "code" | "wiring">("simulator");
  const [isWiringOpen, setIsWiringOpen] = useState(false);

  // Hardware State
  const [hardwareState, setHardwareState] = useState<HardwareState>({
    servoAngle: 0,
    gateStatus: "CLOSED",
    ledState: false,
    sentinelActive: false,
    ultrasonicDistance: 35,
    objectDetected: false,
    comPort: "COM3 (USB Serial)",
    isConnected: true
  });

  // LLM Intent & Response State
  const [latestIntent, setLatestIntent] = useState<IntentType | null>(null);
  const [latestResponse, setLatestResponse] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);

  // Serial Logs
  const [serialLogs, setSerialLogs] = useState<SerialLogItem[]>([
    {
      id: "1",
      timestamp: new Date().toLocaleTimeString(),
      direction: "SYS",
      message: "NovaVoice Assistant & Serial Controller initialized.",
      type: "info"
    },
    {
      id: "2",
      timestamp: new Date().toLocaleTimeString(),
      direction: "SYS",
      message: "Connected to Arduino UNO on COM3 @ 9600 Baud.",
      type: "info"
    },
    {
      id: "3",
      timestamp: new Date().toLocaleTimeString(),
      direction: "RX",
      message: "ARDUINO_READY",
      type: "telemetry"
    }
  ]);

  // Conversation Memory History
  const [conversationHistory, setConversationHistory] = useState<ConversationMessage[]>([
    { id: "1", sender: "assistant", text: "NovaVoice online. Serial connection established with Arduino UNO on COM3.", timestamp: "12:00:00 PM" }
  ]);

  // Helper to add serial log
  const addLog = useCallback((direction: "TX" | "RX" | "SYS" | "ERR", message: string, type: "command" | "telemetry" | "ai" | "info" | "error" = "info") => {
    const newLog: SerialLogItem = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      direction,
      message,
      type
    };
    setSerialLogs((prev) => [...prev, newLog]);
  }, []);

  // Voice Interruption Handler
  const handleInterruptSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  // Terminal Reboot Animation Sequence
  const handleRebootSequence = useCallback(() => {
    addLog("SYS", "==============================================", "info");
    addLog("SYS", "⚡ REBOOTING NOVAVOICE EMBEDDED OS v1.0.4...", "info");
    addLog("SYS", "==============================================", "info");
    
    setTimeout(() => addLog("SYS", " [1/4] Initializing Python 3.12 Runtime...", "info"), 150);
    setTimeout(() => addLog("SYS", " [2/4] Scanning USB Serial Ports: COM3 Found (CH340 Driver)", "info"), 300);
    setTimeout(() => addLog("SYS", " [3/4] Connecting to Gemini 2.5 Flash API... OK", "ai"), 450);
    setTimeout(() => addLog("RX", " [4/4] ARDUINO_UNO_BOOT: HC-SR04, SG90, LED OK", "telemetry"), 600);
    setTimeout(() => addLog("SYS", "🚀 NOVAVOICE SYSTEM READY. Awaiting speech or serial commands.", "info"), 750);
  }, [addLog]);

  // Text To Speech Synthesis
  const speakText = useCallback((text: string) => {
    if (!autoSpeak || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel(); // Stop ongoing speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("Speech synthesis error:", e);
    }
  }, [autoSpeak]);

  // Execute Serial Command & update Hardware
  const executeSerialCommand = useCallback((command: string) => {
    const cmd = command.trim().toUpperCase();
    addLog("TX", `-> Sent command to Arduino: ${cmd}`, "command");

    if (cmd === "OPEN") {
      setHardwareState((prev) => ({
        ...prev,
        servoAngle: 90,
        gateStatus: "OPEN"
      }));
      setTimeout(() => addLog("RX", "ACK:GATE_OPENED", "telemetry"), 150);
    } 
    else if (cmd === "CLOSE") {
      setHardwareState((prev) => ({
        ...prev,
        servoAngle: 0,
        gateStatus: "CLOSED"
      }));
      setTimeout(() => addLog("RX", "ACK:GATE_CLOSED", "telemetry"), 150);
    } 
    else if (cmd === "LEDON") {
      setHardwareState((prev) => ({ ...prev, ledState: true }));
      setTimeout(() => addLog("RX", "ACK:LED_ON", "telemetry"), 150);
    } 
    else if (cmd === "LEDOFF") {
      setHardwareState((prev) => ({ ...prev, ledState: false }));
      setTimeout(() => addLog("RX", "ACK:LED_OFF", "telemetry"), 150);
    } 
    else if (cmd === "START") {
      setHardwareState((prev) => ({ ...prev, sentinelActive: true }));
      setTimeout(() => addLog("RX", "ACK:SENTINEL_ENABLED", "telemetry"), 150);
    } 
    else if (cmd === "STOP") {
      setHardwareState((prev) => ({ ...prev, sentinelActive: false, objectDetected: false }));
      setTimeout(() => addLog("RX", "ACK:SENTINEL_DISABLED", "telemetry"), 150);
    } 
    else if (cmd === "STATUS") {
      setTimeout(() => {
        addLog("RX", `DIST:${hardwareState.ultrasonicDistance}`, "telemetry");
      }, 150);
    }
  }, [addLog, hardwareState.ultrasonicDistance]);

  // Process voice commands entirely offline with the local regex matcher
  const handleAnalyzeCommand = async (userText: string) => {
    if (isInvalidAudioText(userText)) {
      addLog("SYS", `Audio input ignored (unintelligible, empty, or noise)`, "info");
      return;
    }

    setIsProcessing(true);
    addLog("SYS", `👤 User Spoke: "${userText}"`, "info");

    // Add user message to conversation history
    setConversationHistory((prev) => [
      ...prev,
      { id: Math.random().toString(), sender: "user", text: userText, timestamp: new Date().toLocaleTimeString() }
    ]);

    // 1. LOCAL INTENT MATCH FIRST (Sub-1ms, zero API call, zero quota usage)
    const localMatch = matchLocalIntent(userText, hardwareState.ultrasonicDistance);

    if (localMatch) {
      setLatestIntent(localMatch.intent);
      setLatestResponse(localMatch.response);

      setConversationHistory((prev) => [
        ...prev,
        { id: Math.random().toString(), sender: "assistant", text: localMatch.response, timestamp: new Date().toLocaleTimeString() }
      ]);

      addLog("SYS", `⚡ Local Intent Match: ${localMatch.intent} | Engine: local-fast-regex`, "ai");
      addLog("SYS", `🔊 Nova Spoke: "${localMatch.response}"`, "ai");

      speakText(localMatch.response);
      executeSerialCommand(localMatch.serialCommand);
      setIsProcessing(false);
      return;
    }

    // 2. UNRECOGNIZED COMMANDS / GENERAL CHAT: use the local regex matcher directly
    const localFallback = matchLocalIntent(userText, hardwareState.ultrasonicDistance);
    if (localFallback) {
      setLatestIntent(localFallback.intent);
      setLatestResponse(localFallback.response);

      setConversationHistory((prev) => [
        ...prev,
        { id: Math.random().toString(), sender: "assistant", text: localFallback.response, timestamp: new Date().toLocaleTimeString() }
      ]);

      addLog("SYS", `⚡ Local Fallback Match: ${localFallback.intent} | Engine: local-fast-regex`, "ai");
      addLog("SYS", `🔊 Nova Spoke: "${localFallback.response}"`, "ai");

      speakText(localFallback.response);
      executeSerialCommand(localFallback.serialCommand);
    } else {
      const fallbackMsg = `Received query: "${userText}". USB Serial connection to Arduino is active on COM3.`;
      setLatestIntent("GENERAL_CHAT");
      setLatestResponse(fallbackMsg);

      setConversationHistory((prev) => [
        ...prev,
        { id: Math.random().toString(), sender: "assistant", text: fallbackMsg, timestamp: new Date().toLocaleTimeString() }
      ]);

      speakText(fallbackMsg);
    }

    setIsProcessing(false);
  };

  // Sentinel Motion Detection Background Trigger
  useEffect(() => {
    if (!hardwareState.sentinelActive) return;

    const isClose = hardwareState.ultrasonicDistance <= 15;

    if (isClose && !hardwareState.objectDetected) {
      setHardwareState((prev) => ({ ...prev, objectDetected: true, ledState: true }));
      addLog("RX", "OBJECT", "telemetry");
      addLog("SYS", "⚠️ [SENTINEL ALERT] Motion detected near ultrasonic sensor!", "error");
      speakText("Warning. Motion detected.");
    } else if (!isClose && hardwareState.objectDetected) {
      setHardwareState((prev) => ({ ...prev, objectDetected: false, ledState: false }));
      addLog("RX", "CLEAR", "telemetry");
      addLog("SYS", "✅ [SENTINEL CLEAR] Monitored area secure.", "info");
      speakText("Area secure.");
    }
  }, [hardwareState.ultrasonicDistance, hardwareState.sentinelActive, hardwareState.objectDetected, addLog, speakText]);

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-slate-300 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950 antialiased">
      
      {/* Top Header Navigation */}
      <Header
        hardwareState={hardwareState}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenWiring={() => setIsWiringOpen(true)}
        onSelectComPort={(port) => {
          setHardwareState((prev) => ({ ...prev, comPort: port }));
          addLog("SYS", `Selected Serial Port: ${port}`, "info");
        }}
        onToggleConnection={() => {
          setHardwareState((prev) => ({ ...prev, isConnected: !prev.isConnected }));
          addLog("SYS", `USB Serial state toggled: ${!hardwareState.isConnected ? "CONNECTED" : "DISCONNECTED"}`, "info");
        }}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* Tab 1: Interactive Hardware Simulator & Voice Console */}
        {activeTab === "simulator" && (
          <div className="space-y-6">
            
            {/* Top Row: Virtual Arduino Board */}
            <VirtualArduino
              state={hardwareState}
              onUpdateDistance={(dist) => setHardwareState((prev) => ({ ...prev, ultrasonicDistance: dist }))}
              onSendCommand={executeSerialCommand}
              onToggleSentinel={() => executeSerialCommand(hardwareState.sentinelActive ? "STOP" : "START")}
            />

            {/* Bottom Grid: Voice Console & Quick Terminal Preview */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <VoiceConsole
                onAnalyzeCommand={handleAnalyzeCommand}
                latestIntent={latestIntent}
                latestResponse={latestResponse}
                isProcessing={isProcessing}
                autoSpeak={autoSpeak}
                setAutoSpeak={setAutoSpeak}
                conversationHistory={conversationHistory}
                onInterruptSpeech={handleInterruptSpeech}
              />

              <SerialTerminal
                logs={serialLogs}
                onClearLogs={() => setSerialLogs([])}
                onSendRawCommand={executeSerialCommand}
                onRebootSequence={handleRebootSequence}
              />
            </div>

          </div>
        )}

        {/* Tab 2: Full Serial Terminal View */}
        {activeTab === "terminal" && (
          <div className="space-y-6">
            <SerialTerminal
              logs={serialLogs}
              onClearLogs={() => setSerialLogs([])}
              onSendRawCommand={executeSerialCommand}
              onRebootSequence={handleRebootSequence}
            />
          </div>
        )}

        {/* Tab 3: Complete Python & Arduino Source Code Explorer */}
        {activeTab === "code" && (
          <div className="space-y-6">
            <CodeWorkspace />
          </div>
        )}

      </main>

      {/* Hardware Wiring Modal Overlay */}
      <WiringModal
        isOpen={isWiringOpen}
        onClose={() => setIsWiringOpen(false)}
      />

      {/* Footer */}
      <footer className="bg-[#111216] border-t border-slate-800 py-4 mt-auto">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-slate-500 font-mono flex items-center justify-center gap-2">
          <span>NovaVoice Embedded AI Assistant</span>
          <span className="text-slate-700">|</span>
          <span className="text-cyan-500/80">Gemini 2.5 + USB Serial Arduino UNO</span>
        </div>
      </footer>

    </div>
  );
}
