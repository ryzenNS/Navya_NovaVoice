import React, { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Send, Volume2, VolumeX, Sparkles, RefreshCw, Zap, Square, MessageSquare, ChevronDown, ChevronUp, AlertTriangle, CheckCircle2, Cpu } from "lucide-react";
import { IntentType, ConversationMessage } from "../types";
import { isInvalidAudioText, clearUIErrorState } from "../lib/localIntentMatcher";

interface VoiceConsoleProps {
  onAnalyzeCommand: (text: string) => Promise<void>;
  latestIntent: IntentType | null;
  latestResponse: string | null;
  isProcessing: boolean;
  autoSpeak: boolean;
  setAutoSpeak: (val: boolean) => void;
  conversationHistory?: ConversationMessage[];
  onInterruptSpeech?: () => void;
}

export const VoiceConsole: React.FC<VoiceConsoleProps> = ({
  onAnalyzeCommand,
  latestIntent,
  latestResponse,
  isProcessing,
  autoSpeak,
  setAutoSpeak,
  conversationHistory = [],
  onInterruptSpeech
}) => {
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcriptionStatus, setTranscriptionStatus] = useState<string>("");
  const [speechSupported, setSpeechSupported] = useState(false);
  const [activeSpeechEngine, setActiveSpeechEngine] = useState<"web-speech" | "whisper" | "text-only">("web-speech");
  const [micError, setMicError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);

  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const micErrorTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-clearing error banner helper (automatically hides/dismisses after 3 seconds)
  const setAutoClearingMicError = (msg: string | null) => {
    if (micErrorTimerRef.current) {
      clearTimeout(micErrorTimerRef.current);
      micErrorTimerRef.current = null;
    }
    setMicError(msg);
    if (msg) {
      micErrorTimerRef.current = setTimeout(() => {
        setMicError(null);
      }, 3000);
    }
  };

  // Check browser speech recognition support on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        setSpeechSupported(true);
        setActiveSpeechEngine("web-speech");
      } else {
        setSpeechSupported(false);
        setActiveSpeechEngine("text-only");
      }
    }
  }, []);

  // Cleanup Web Audio API stream and context
  const stopAudioAnalyzer = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setAudioLevel(0);
  };

  // Start Realtime Web Audio API Microphone Level Analyzer with stream
  const startAudioAnalyzerWithStream = (stream: MediaStream) => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateVolume = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const average = sum / dataArray.length;
        const norm = Math.min(100, Math.max(10, Math.round((average / 128) * 100)));
        setAudioLevel(norm);
        animFrameRef.current = requestAnimationFrame(updateVolume);
      };
      updateVolume();
    } catch (err) {
      console.warn("Audio Context setup warning:", err);
    }
  };

  const startAudioAnalyzer = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      mediaStreamRef.current = stream;
      startAudioAnalyzerWithStream(stream);
    } catch (err) {
      console.warn("Audio Stream setup warning:", err);
    }
  };

  // Start browser-native speech recognition for fully offline voice commands
  const startListening = async () => {
    setAutoClearingMicError(null);
    if (onInterruptSpeech) onInterruptSpeech();

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setActiveSpeechEngine("text-only");
      setAutoClearingMicError("Offline speech recognition is not supported in this browser.");
      return;
    }

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {}
      }

      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = "en-US";

      rec.onstart = () => {
        setIsListening(true);
        startAudioAnalyzer();
      };

      rec.onresult = async (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() || "";
        if (!transcript) return;

        setInputText(transcript);

        if (event.results?.[0]?.isFinal) {
          setIsListening(false);
          stopAudioAnalyzer();
          if (!isInvalidAudioText(transcript)) {
            await onAnalyzeCommand(transcript);
          }
        }
      };

      rec.onerror = (event: any) => {
        console.warn("SpeechRecognition error:", event.error);
        setIsListening(false);
        stopAudioAnalyzer();

        if (event.error === "service-not-allowed" || event.error === "not-allowed") {
          setAutoClearingMicError("Microphone permission was denied. Please allow it and try again.");
        } else if (event.error !== "no-speech") {
          setAutoClearingMicError("Speech recognition is unavailable offline in this browser.");
        }
      };

      rec.onend = () => {
        setIsListening(false);
        stopAudioAnalyzer();
      };

      recognitionRef.current = rec;
      rec.start();
    } catch (err: any) {
      console.warn("SpeechRecognition launch error:", err);
      setAutoClearingMicError("Speech recognition could not be started. Please type your command instead.");
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
    setIsListening(false);
    stopAudioAnalyzer();
  };

  const toggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isProcessing) return;
    if (onInterruptSpeech) onInterruptSpeech();
    const command = inputText.trim();
    setInputText("");
    setMicError(null);
    await onAnalyzeCommand(command);
    setMicError(null);
  };

  const handlePresetClick = async (phrase: string) => {
    if (onInterruptSpeech) onInterruptSpeech();
    setInputText("");
    setMicError(null);
    await onAnalyzeCommand(phrase);
    setMicError(null);
  };

  return (
    <div className="bg-[#0F1014] rounded-2xl border border-slate-800 p-5 shadow-2xl flex flex-col justify-between">
      
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800 flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.2)]">
            <Mic className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white font-mono tracking-tight flex items-center gap-2">
              Nova Voice Console
              {activeSpeechEngine === "web-speech" ? (
                <span className="text-[10px] text-emerald-400 font-normal bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded flex items-center gap-1">
                  <CheckCircle2 className="w-2.5 h-2.5" /> OFFLINE SPEECH
                </span>
              ) : activeSpeechEngine === "whisper" ? (
                <span className="text-[10px] text-cyan-400 font-normal bg-cyan-950/60 border border-cyan-800/50 px-2 py-0.5 rounded flex items-center gap-1">
                  <Zap className="w-2.5 h-2.5 text-cyan-400" /> LOCAL FALLBACK
                </span>
              ) : (
                <span className="text-[10px] text-amber-400 font-normal bg-amber-950/60 border border-amber-800/50 px-2 py-0.5 rounded">
                  TEXT MODE
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-500 font-mono">Wake word <span className="text-cyan-400 font-bold uppercase">"NOVA"</span></p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Voice Interruption Button */}
          {onInterruptSpeech && (
            <button
              onClick={onInterruptSpeech}
              className="px-2.5 py-1 rounded-full text-xs font-mono font-medium text-amber-400 bg-amber-950/40 hover:bg-amber-900/60 border border-amber-800/60 transition-colors flex items-center gap-1"
              title="Stop TTS Audio / Interrupt Voice"
            >
              <Square className="w-3 h-3 fill-amber-400" />
              <span>Interrupt</span>
            </button>
          )}

          {/* TTS Toggle */}
          <button
            onClick={() => setAutoSpeak(!autoSpeak)}
            className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-medium transition-colors border ${
              autoSpeak
                ? "bg-cyan-950/50 text-cyan-300 border-cyan-800/60"
                : "bg-[#1C1D24] text-slate-400 border-slate-700 hover:text-slate-200"
            }`}
            title="Toggle browser text-to-speech audio playback"
          >
            {autoSpeak ? <Volume2 className="w-4 h-4 text-cyan-400" /> : <VolumeX className="w-4 h-4" />}
            <span>TTS: {autoSpeak ? "ON" : "OFF"}</span>
          </button>
        </div>
      </div>

      {/* Mic Error Notice Banner if any */}
      {micError && (
        <div className="mt-3 p-2.5 bg-amber-950/60 border border-amber-800/80 rounded-xl flex items-start gap-2.5 text-amber-200 font-mono text-xs">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-bold">{micError}</span>
            <div className="text-[10px] text-amber-300/80 mt-1">
              Tip: You can type your command in the input box below or click any preset button.
            </div>
          </div>
          <button
            onClick={() => setMicError(null)}
            className="text-amber-400 hover:text-white text-xs font-bold px-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* Radial Listening Visualizer & Real-time Mic Meter */}
      <div className="my-3 py-3 bg-[#0A0A0B] rounded-xl border border-slate-800/80 flex flex-col items-center justify-center relative overflow-hidden">
        <div className="relative flex items-center justify-center my-2">
          <div className={`absolute w-32 h-32 border border-cyan-500/20 rounded-full ${isListening || isProcessing ? "animate-ping" : ""}`}></div>
          <div className="absolute w-24 h-24 border border-cyan-500/40 rounded-full"></div>
          <div className="w-16 h-16 rounded-full bg-cyan-500/10 flex items-center justify-center shadow-[0_0_35px_rgba(6,182,212,0.2)] border border-cyan-500/30">
            {/* Realtime Audio Volume Equalizer Bars */}
            <div className="flex items-end gap-1 h-5">
              <div
                className="w-1 bg-cyan-400 rounded-full transition-all duration-75"
                style={{ height: isListening ? `${Math.max(15, audioLevel * 0.7)}%` : "30%" }}
              />
              <div
                className="w-1 bg-cyan-400 rounded-full transition-all duration-75"
                style={{ height: isListening ? `${Math.max(25, audioLevel * 1.0)}%` : "50%" }}
              />
              <div
                className="w-1 bg-cyan-400 rounded-full transition-all duration-75"
                style={{ height: isListening ? `${Math.max(15, audioLevel * 0.8)}%` : "30%" }}
              />
              <div
                className="w-1 bg-cyan-400 rounded-full transition-all duration-75"
                style={{ height: isListening ? `${Math.max(30, audioLevel * 1.1)}%` : "70%" }}
              />
              <div
                className="w-1 bg-cyan-400 rounded-full transition-all duration-75"
                style={{ height: isListening ? `${Math.max(10, audioLevel * 0.5)}%` : "20%" }}
              />
            </div>
          </div>
        </div>

        <div className="mt-1 text-center">
          <div className="text-cyan-400 font-mono text-xs font-semibold tracking-wide">
            {isTranscribing
              ? transcriptionStatus || "Listening with offline speech recognition..."
              : isListening
              ? `Listening... Speak now (Volume: ${audioLevel}%)`
              : isProcessing
              ? "Analyzing intent with AI..."
              : "Nova Voice Assistant Ready"}
          </div>
          <div className="text-slate-500 text-[11px] mt-0.5 italic">
            Say "Nova open the gate" or "Nova status check"
          </div>
        </div>
      </div>

      {/* Voice Prompt Form & Mic Button */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleMic}
          disabled={isTranscribing}
          className={`p-2.5 rounded-xl border transition-all flex items-center justify-center shrink-0 ${
            isListening
              ? "bg-red-500 text-white border-red-400 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.5)]"
              : isTranscribing
              ? "bg-amber-500/20 text-amber-300 border-amber-500/50"
              : "bg-[#1C1D24] hover:bg-slate-800 text-slate-200 border-slate-700"
          }`}
          title={isListening ? "Click to stop recording" : "Click to activate Microphone"}
        >
          {isTranscribing ? (
            <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
          ) : isListening ? (
            <MicOff className="w-4 h-4" />
          ) : (
            <Mic className="w-4 h-4 text-cyan-400" />
          )}
        </button>

        <div className="relative flex-1">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder='e.g. "Nova, open the gate"'
            className="w-full bg-[#0A0A0B] border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500 font-mono"
          />
          {isListening && (
            <span className="absolute right-3 top-2.5 text-[10px] text-red-400 font-mono animate-pulse flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
              RECORDING
            </span>
          )}
          {isTranscribing && (
            <span className="absolute right-3 top-2.5 text-[10px] text-cyan-400 font-mono animate-pulse flex items-center gap-1">
              OFFLINE LISTENING...
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={!inputText.trim() || isProcessing}
          className="p-2 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl transition-all shadow-[0_0_12px_rgba(6,182,212,0.3)] flex items-center justify-center shrink-0"
        >
          {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </form>

      {/* Quick Voice Preset Chips */}
      <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        <span className="text-[10px] font-mono text-slate-500 uppercase font-semibold shrink-0">Quick Voice:</span>
        {[
          "Open Gate",
          "Close Gate",
          "Turn On Light",
          "Turn Off Light",
          "Enable Sentinel",
          "Disable Sentinel",
          "Status Check"
        ].map((phrase) => (
          <button
            key={phrase}
            type="button"
            onClick={() => handlePresetClick(phrase)}
            className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-[#181920] hover:bg-cyan-950/80 hover:text-cyan-300 hover:border-cyan-700/60 text-slate-400 border border-slate-800 transition-all shrink-0 cursor-pointer"
          >
            {phrase}
          </button>
        ))}
      </div>

      {/* AI Intent & Response Display */}
      <div className="mt-3 bg-[#0A0A0B] rounded-xl p-3 border border-slate-800/90 relative overflow-hidden flex flex-col justify-between">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1.5 uppercase font-bold tracking-wider">
            <Sparkles className="w-3 h-3 text-cyan-400" /> Intent Result
          </span>

          {latestIntent ? (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950/60 text-cyan-300 border border-cyan-800/60">
              {latestIntent}
            </span>
          ) : (
            <span className="text-[10px] font-mono text-slate-600">Awaiting voice command...</span>
          )}
        </div>

        <div className="py-1">
          {latestResponse ? (
            <p className="text-xs font-mono text-cyan-300 font-medium italic">
              "{latestResponse}"
            </p>
          ) : (
            <p className="text-[11px] font-mono text-slate-600 italic">
              Say "Nova open the gate" or "Nova status check"
            </p>
          )}
        </div>
      </div>

      {/* Smooth Conversation History Drawer */}
      <div className="mt-3">
        <button
          onClick={() => setShowHistory(!showHistory)}
          className="w-full flex items-center justify-between py-1 px-2.5 bg-[#16171D] hover:bg-slate-800 rounded-lg text-[11px] font-mono text-slate-400 border border-slate-800 transition-colors"
        >
          <span className="flex items-center gap-1.5 text-cyan-400">
            <MessageSquare className="w-3 h-3" />
            <span>Conversation Memory ({conversationHistory.length})</span>
          </span>
          {showHistory ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {showHistory && (
          <div className="mt-2 max-h-32 overflow-y-auto space-y-1.5 p-2 bg-[#08090C] rounded-lg border border-slate-800 font-mono text-[11px]">
            {conversationHistory.length === 0 ? (
              <p className="text-slate-600 italic text-center py-2">No conversation history yet.</p>
            ) : (
              conversationHistory.map((msg) => (
                <div key={msg.id} className={`p-1.5 rounded flex items-start gap-2 ${
                  msg.sender === "user" ? "bg-slate-900/60 text-slate-300" : "bg-cyan-950/40 text-cyan-200 border-l-2 border-cyan-500"
                }`}>
                  <span className="font-bold text-[10px] shrink-0 text-slate-500 uppercase">
                    [{msg.sender === "user" ? "YOU" : "NOVA"}]:
                  </span>
                  <span className="flex-1">{msg.text}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Instant Demo Quick Presets */}
      <div className="mt-3 pt-2 border-t border-slate-800">
        <span className="text-[10px] font-mono text-slate-500 block mb-1 uppercase tracking-wider font-bold">Preset Commands:</span>
        <div className="flex flex-wrap gap-1.5">
          {[
            "Nova open the gate",
            "Nova close the door",
            "Nova enable sentinel mode",
            "Nova turn on the light",
            "Nova status check"
          ].map((phrase, idx) => (
            <button
              key={idx}
              onClick={() => handlePresetClick(phrase)}
              className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#16171D] hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors flex items-center gap-1"
            >
              <Zap className="w-3 h-3 text-cyan-400" />
              <span>"{phrase}"</span>
            </button>
          ))}
        </div>
      </div>

    </div>
  );
};


