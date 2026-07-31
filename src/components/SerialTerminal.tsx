import React, { useState, useRef, useEffect } from "react";
import { Terminal, Send, Trash2, ArrowUpRight, ArrowDownLeft, Play, Sparkles, Cpu } from "lucide-react";
import { SerialLogItem } from "../types";

interface SerialTerminalProps {
  logs: SerialLogItem[];
  onClearLogs: () => void;
  onSendRawCommand: (cmd: string) => void;
  onRebootSequence?: () => void;
}

export const SerialTerminal: React.FC<SerialTerminalProps> = ({
  logs,
  onClearLogs,
  onSendRawCommand,
  onRebootSequence
}) => {
  const [customCmd, setCustomCmd] = useState("");
  const [filter, setFilter] = useState<"ALL" | "TX" | "RX" | "ERR">("ALL");
  const [showAsciiBanner, setShowAsciiBanner] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom on new log
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customCmd.trim()) return;
    onSendRawCommand(customCmd.trim().toUpperCase());
    setCustomCmd("");
  };

  const filteredLogs = logs.filter((log) => {
    if (filter === "ALL") return true;
    if (filter === "TX") return log.direction === "TX";
    if (filter === "RX") return log.direction === "RX";
    if (filter === "ERR") return log.direction === "ERR" || log.type === "error";
    return true;
  });

  const getLogColorClass = (log: SerialLogItem) => {
    if (log.type === "error" || log.direction === "ERR") return "text-red-400 font-bold bg-red-950/30 border-l-2 border-red-500 pl-2";
    if (log.type === "ai") return "text-cyan-300 bg-cyan-950/20";
    if (log.direction === "TX") return "text-emerald-400";
    if (log.direction === "RX") return "text-cyan-300";
    if (log.message.includes("Warning") || log.message.includes("OBJECT")) return "text-amber-400 font-bold bg-amber-950/30";
    return "text-slate-300";
  };

  return (
    <div className="bg-[#0F1014] rounded-2xl border border-slate-800 p-5 shadow-2xl flex flex-col h-[540px]">
      
      {/* Terminal Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0 flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-mono shadow-[0_0_10px_rgba(6,182,212,0.2)]">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white font-mono tracking-tight flex items-center gap-2">
              System Terminal <span className="text-[10px] text-emerald-400 font-normal bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded">9600 BAUD</span>
            </h3>
            <p className="text-[11px] text-slate-500 font-mono">Pyserial Realtime Serial Data Monitor</p>
          </div>
        </div>

        {/* Action Buttons & Filter Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowAsciiBanner(!showAsciiBanner)}
            className={`px-2.5 py-1 rounded text-[11px] font-mono border transition-colors flex items-center gap-1 ${
              showAsciiBanner ? "bg-cyan-950/60 text-cyan-300 border-cyan-800/60" : "bg-[#1C1D24] text-slate-400 border-slate-700 hover:text-slate-200"
            }`}
            title="Toggle ASCII Logo Banner"
          >
            <Sparkles className="w-3 h-3 text-cyan-400" />
            <span>ASCII Logo</span>
          </button>

          {onRebootSequence && (
            <button
              onClick={onRebootSequence}
              className="px-2.5 py-1 rounded text-[11px] font-mono bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/20 transition-colors flex items-center gap-1"
              title="Run Terminal Boot Animation Sequence"
            >
              <Play className="w-3 h-3 text-cyan-400" />
              <span>Boot Seq</span>
            </button>
          )}

          <div className="flex bg-[#0A0A0B] p-1 rounded-lg border border-slate-800">
            {(["ALL", "TX", "RX", "ERR"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors ${
                  filter === f ? "bg-cyan-500 text-slate-950 font-bold shadow-[0_0_8px_rgba(6,182,212,0.4)]" : "text-slate-500 hover:text-slate-300"
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <button
            onClick={onClearLogs}
            className="p-1.5 bg-[#1C1D24] hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-lg border border-slate-700 transition-colors"
            title="Clear Console Logs"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Terminal Console Logs Container */}
      <div
        ref={scrollRef}
        className="flex-1 bg-[#0D0E12] my-3 rounded-xl border border-slate-800/90 p-4 font-mono text-[11px] leading-relaxed overflow-y-auto space-y-1.5 scrollbar-thin scrollbar-thumb-slate-800"
      >
        {/* Colorful ASCII Banner Header */}
        {showAsciiBanner && (
          <div className="mb-4 p-3 bg-[#08090C] border border-cyan-900/40 rounded-lg text-cyan-400 select-none overflow-x-auto shadow-inner">
            <pre className="text-[10px] leading-none font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-300 font-mono">
{`  _  _  _____  _   _  ___  _  _  _____  _____  ___  _____ 
 | \\| ||     || | | ||   || | | ||     ||     ||   ||     |
 | .  ||  |  || v v || - || | | ||  |  ||  |  || - ||  ___|
 |_|\\_||_____||_/\\_/||_|_| \\___/ |_____||_____||_|_||_____|`}
            </pre>
            <div className="mt-2 pt-2 border-t border-cyan-900/30 flex items-center justify-between text-[10px] text-slate-400">
              <span className="text-cyan-300 font-semibold">NovaVoice Hardware & Voice OS v1.0</span>
              <span className="text-emerald-400">Arduino UNO (ATmega328P)</span>
              <span className="text-slate-500">USB @ 9600 N81</span>
            </div>
          </div>
        )}

        {filteredLogs.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-slate-600 italic">
            No serial traffic logged yet... Send a command or speak to NovaVoice!
          </div>
        ) : (
          filteredLogs.map((log) => (
            <div key={log.id} className={`py-0.5 rounded flex items-start gap-2.5 ${getLogColorClass(log)}`}>
              <span className="text-slate-600 text-[10px] select-none shrink-0">[{log.timestamp}]</span>
              
              <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold shrink-0 ${
                log.direction === "TX" ? "bg-emerald-950/60 text-emerald-400 border border-emerald-800/50" :
                log.direction === "RX" ? "bg-cyan-950/60 text-cyan-300 border border-cyan-800/50" :
                log.direction === "ERR" ? "bg-red-950/60 text-red-400 border border-red-800/50" : "bg-[#1C1D24] text-slate-400"
              }`}>
                {log.direction === "TX" && <ArrowUpRight className="w-3 h-3 inline mr-0.5" />}
                {log.direction === "RX" && <ArrowDownLeft className="w-3 h-3 inline mr-0.5" />}
                {log.direction}
              </span>

              <span className="break-all whitespace-pre-wrap">{log.message}</span>
            </div>
          ))
        )}
      </div>

      {/* Manual Command Transmit Bar */}
      <form onSubmit={handleSend} className="flex items-center gap-2 shrink-0">
        <div className="relative flex-1">
          <span className="absolute left-3 top-2.5 text-cyan-400 font-mono text-xs font-bold">&gt;</span>
          <input
            type="text"
            value={customCmd}
            onChange={(e) => setCustomCmd(e.target.value)}
            placeholder="Command (e.g. OPEN, CLOSE, LEDON, LEDOFF, START, STOP, STATUS)"
            className="w-full bg-[#0A0A0B] border border-slate-800 rounded-xl py-2 pl-7 pr-4 text-xs font-mono text-cyan-300 placeholder-slate-600 focus:outline-none focus:border-cyan-500 uppercase"
          />
        </div>

        <button
          type="submit"
          disabled={!customCmd.trim()}
          className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl transition-all font-mono text-xs flex items-center gap-1.5 shadow-[0_0_12px_rgba(6,182,212,0.3)] shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span>SEND TX</span>
        </button>
      </form>
    </div>
  );
};

