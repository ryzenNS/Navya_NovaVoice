import React from "react";
import { Cpu, Radio, Terminal, Code, HelpCircle } from "lucide-react";
import { HardwareState } from "../types";

interface HeaderProps {
  hardwareState: HardwareState;
  activeTab: "simulator" | "terminal" | "code" | "wiring";
  setActiveTab: (tab: "simulator" | "terminal" | "code" | "wiring") => void;
  onOpenWiring: () => void;
  onSelectComPort?: (port: string) => void;
  onToggleConnection?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  hardwareState,
  activeTab,
  setActiveTab,
  onOpenWiring,
  onSelectComPort,
  onToggleConnection
}) => {
  const comPorts = ["COM3 (USB Serial)", "COM1 (Serial)", "COM4 (Arduino UNO)", "COM7 (FTDI)", "/dev/ttyUSB0"];

  return (
    <header className="border-b border-slate-800 bg-[#111216] px-4 sm:px-6 py-3 shadow-2xl relative z-20">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Logo & Brand Title */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded bg-cyan-500 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.5)] shrink-0">
              <Cpu className="w-5 h-5 text-slate-950 font-bold" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white font-mono flex items-center gap-1.5">
                NovaVoice <span className="text-cyan-400 text-xs font-mono font-semibold align-top ml-1 bg-cyan-950/60 border border-cyan-800/50 px-1.5 py-0.5 rounded">v1.0.4</span>
              </h1>
              <p className="text-[10px] text-slate-400 uppercase tracking-[0.2em] font-medium">
                Embedded AI Assistant & Hardware Controller
              </p>
            </div>
          </div>

          {/* Connection Status Badge on Mobile */}
          <div className="md:hidden flex items-center gap-2 px-3 py-1 bg-[#1C1D24] rounded-full border border-slate-700">
            <div className={`w-2 h-2 rounded-full ${hardwareState.isConnected ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-amber-500"}`} />
            <span className="text-xs font-mono text-slate-300">{hardwareState.isConnected ? "SERIAL: ONLINE" : "SIMULATED"}</span>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 bg-[#0A0A0B] p-1.5 rounded-xl border border-slate-800/90 w-full md:w-auto justify-center overflow-x-auto">
          <button
            onClick={() => setActiveTab("simulator")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all whitespace-nowrap ${
              activeTab === "simulator"
                ? "bg-cyan-500 text-slate-950 shadow-[0_0_12px_rgba(6,182,212,0.4)]"
                : "text-slate-400 hover:text-slate-200 hover:bg-[#16171D]"
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Hardware Sandbox</span>
          </button>

          <button
            onClick={() => setActiveTab("terminal")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all whitespace-nowrap ${
              activeTab === "terminal"
                ? "bg-cyan-500 text-slate-950 shadow-[0_0_12px_rgba(6,182,212,0.4)]"
                : "text-slate-400 hover:text-slate-200 hover:bg-[#16171D]"
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Serial Terminal</span>
          </button>

          <button
            onClick={() => setActiveTab("code")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all whitespace-nowrap ${
              activeTab === "code"
                ? "bg-cyan-500 text-slate-950 shadow-[0_0_12px_rgba(6,182,212,0.4)]"
                : "text-slate-400 hover:text-slate-200 hover:bg-[#16171D]"
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            <span>Code Workspace</span>
          </button>
        </div>

        {/* Action Controls & Interactive Hardware Status Badges */}
        <div className="hidden lg:flex items-center gap-3">
          <button
            onClick={onOpenWiring}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono font-medium text-cyan-300 bg-cyan-950/40 hover:bg-cyan-900/60 border border-cyan-800/60 transition-colors shadow-sm"
          >
            <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
            <span>Wiring Guide</span>
          </button>

          {/* Interactive COM Port Dropdown */}
          <div className="flex items-center gap-2 px-3 py-1 bg-[#1C1D24] rounded-full border border-slate-700">
            <button 
              onClick={onToggleConnection} 
              title="Click to toggle USB serial connection"
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <div className={`w-2 h-2 rounded-full ${hardwareState.isConnected ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]"}`} />
            </button>
            <span className="text-[11px] font-mono text-slate-400">SERIAL:</span>
            <select
              value={hardwareState.comPort}
              onChange={(e) => onSelectComPort && onSelectComPort(e.target.value)}
              className="bg-transparent text-xs font-mono font-medium text-cyan-400 focus:outline-none cursor-pointer pr-1"
            >
              {comPorts.map((p) => (
                <option key={p} value={p} className="bg-[#16171D] text-slate-200">{p}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#1C1D24] rounded-full border border-slate-700">
            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
            <span className="text-xs font-mono text-slate-300">GEMINI API: ONLINE</span>
          </div>
        </div>

      </div>
    </header>
  );
};


