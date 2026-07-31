import React from "react";
import { HardwareState } from "../types";
import { Shield, Eye, Lock, Unlock, Lightbulb, Activity, Gauge, Cpu, Zap, Wifi } from "lucide-react";

interface VirtualArduinoProps {
  state: HardwareState;
  onUpdateDistance: (dist: number) => void;
  onSendCommand: (cmd: string) => void;
  onToggleSentinel: () => void;
}

export const VirtualArduino: React.FC<VirtualArduinoProps> = ({
  state,
  onUpdateDistance,
  onSendCommand,
  onToggleSentinel
}) => {
  const isGateOpen = state.servoAngle > 45;
  const isCloseToObject = state.ultrasonicDistance <= 20;

  return (
    <div className="bg-[#0F1014] rounded-2xl border border-slate-800 p-5 shadow-2xl relative overflow-hidden">
      
      {/* Board Top Bar */}
      <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-mono text-xs font-bold shadow-[0_0_10px_rgba(6,182,212,0.2)]">
            UNO
          </div>
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2 font-mono tracking-tight">
              Arduino UNO Hardware Control
            </h2>
            <p className="text-[11px] text-slate-500 uppercase tracking-wider font-mono">USB Serial Stream (`pyserial` @ 9600 Baud)</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className={`px-3 py-1 rounded-full text-xs font-mono font-medium flex items-center gap-2 border ${
            state.sentinelActive 
              ? "bg-amber-950/40 text-amber-400 border-amber-800/60 animate-pulse" 
              : "bg-[#1C1D24] text-slate-400 border-slate-700"
          }`}>
            <Eye className="w-3.5 h-3.5" />
            <span>SENTINEL: {state.sentinelActive ? "ENABLED" : "STANDBY"}</span>
          </div>

          <div className="px-3 py-1 rounded-full text-xs font-mono font-medium bg-[#1C1D24] text-slate-300 border border-slate-700 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
            <span>PORT: {state.comPort}</span>
          </div>
        </div>
      </div>

      {/* Main Hardware Display Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Module 1: SG90 Servo Motor & Gate */}
        <div className="bg-[#16171D] rounded-xl p-4 border border-slate-800 flex flex-col justify-between relative group">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" /> SG90 Servo (Pin 9)
            </span>
            <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${
              isGateOpen 
                ? "bg-emerald-950/40 text-emerald-400 border-emerald-800/60" 
                : "bg-red-950/30 text-red-400 border-red-800/50 uppercase"
            }`}>
              {state.servoAngle}° {isGateOpen ? "OPEN" : "CLOSED"}
            </span>
          </div>

          {/* Animated Servo Graphic */}
          <div className="h-36 bg-[#0A0A0B] rounded-lg border border-slate-800/90 flex flex-col items-center justify-center relative p-3">
            {/* Gate Arm Animation */}
            <div className="relative w-28 h-20 flex items-center justify-center">
              {/* Motor base */}
              <div className="w-12 h-12 bg-cyan-950 rounded-md border-2 border-cyan-500/60 shadow-[0_0_15px_rgba(6,182,212,0.2)] flex items-center justify-center text-[10px] text-cyan-300 font-mono font-bold z-10">
                SG90
              </div>
              {/* Rotating arm */}
              <div 
                className="absolute w-20 h-2.5 bg-cyan-400 rounded-full origin-left left-1/2 shadow-lg transition-all duration-700 ease-out flex items-center justify-end px-1 shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                style={{ transform: `rotate(-${state.servoAngle}deg)` }}
              >
                <div className="w-1.5 h-1.5 bg-[#0A0A0B] rounded-full" />
              </div>
            </div>

            <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-2 font-mono">
              {isGateOpen ? (
                <span className="text-emerald-400 flex items-center gap-1"><Unlock className="w-3 h-3" /> Gate Opened (90°)</span>
              ) : (
                <span className="text-slate-400 flex items-center gap-1"><Lock className="w-3 h-3" /> Gate Barrier Closed (0°)</span>
              )}
            </div>
          </div>

          {/* Servo Direct Actions */}
          <div className="grid grid-cols-2 gap-2 mt-3">
            <button
              onClick={() => onSendCommand("OPEN")}
              className="py-1.5 px-3 rounded-lg text-xs font-mono font-semibold bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-800/60 transition-colors flex items-center justify-center gap-1.5"
            >
              <Unlock className="w-3 h-3" /> OPEN
            </button>
            <button
              onClick={() => onSendCommand("CLOSE")}
              className="py-1.5 px-3 rounded-lg text-xs font-mono font-semibold bg-[#1C1D24] hover:bg-slate-800 text-slate-300 border border-slate-700 transition-colors flex items-center justify-center gap-1.5"
            >
              <Lock className="w-3 h-3" /> CLOSE
            </button>
          </div>
        </div>

        {/* Module 2: HC-SR04 Ultrasonic Distance Sensor */}
        <div className="bg-[#16171D] rounded-xl p-4 border border-slate-800 flex flex-col justify-between relative">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-cyan-400" /> Ultrasonic (Pin 6/7)
            </span>
            <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${
              isCloseToObject ? "bg-red-950/40 text-red-400 border-red-800/60 animate-pulse" : "bg-cyan-950/40 text-cyan-400 border-cyan-800/60"
            }`}>
              {state.ultrasonicDistance} cm
            </span>
          </div>

          {/* Sensor Graphic & Slider */}
          <div className="h-36 bg-[#0A0A0B] rounded-lg border border-slate-800/90 flex flex-col items-center justify-center p-3 relative">
            {/* Visual Eyes */}
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-[#16171D] border-2 border-slate-700 flex items-center justify-center relative overflow-hidden">
                <div className="w-6 h-6 rounded-full bg-cyan-950 border border-cyan-500/60 flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-cyan-400 animate-ping shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
                </div>
              </div>
              <div className="w-10 h-10 rounded-full bg-[#16171D] border-2 border-slate-700 flex items-center justify-center relative overflow-hidden">
                <div className="w-6 h-6 rounded-full bg-cyan-950 border border-cyan-500/60 flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-cyan-400 animate-ping shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
                </div>
              </div>
            </div>

            {/* Distance Bar Visual */}
            <div className="w-full bg-[#16171D] h-2 rounded-full overflow-hidden border border-slate-800 mb-2">
              <div 
                className={`h-full transition-all duration-300 ${
                  isCloseToObject ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]" : "bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.5)]"
                }`}
                style={{ width: `${Math.min(100, (state.ultrasonicDistance / 100) * 100)}%` }}
              />
            </div>

            {/* Proximity Warning Text */}
            <div className="text-[11px] font-mono text-center">
              {isCloseToObject ? (
                <span className="text-red-400 font-bold animate-pulse">⚠️ OBJECT IN THRESHOLD (&lt; 20cm)</span>
              ) : (
                <span className="text-slate-500">Path Clear (&gt; 20cm)</span>
              )}
            </div>
          </div>

          {/* Distance Control Slider */}
          <div className="mt-3">
            <div className="flex justify-between text-[11px] text-slate-400 font-mono mb-1">
              <span>Simulate Range:</span>
              <span className="text-cyan-400 font-bold">{state.ultrasonicDistance} cm</span>
            </div>
            <input
              type="range"
              min="2"
              max="100"
              value={state.ultrasonicDistance}
              onChange={(e) => onUpdateDistance(parseInt(e.target.value, 10))}
              className="w-full accent-cyan-400 cursor-pointer bg-slate-800 h-1.5 rounded-lg"
            />
          </div>
        </div>

        {/* Module 3: LED Indicator & Sentinel Toggle */}
        <div className="bg-[#16171D] rounded-xl p-4 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-emerald-400" /> LED Sentinel (Pin 13)
            </span>
            <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${
              state.ledState ? "bg-emerald-900/30 text-emerald-400 border-emerald-800/50 uppercase" : "bg-[#1C1D24] text-slate-500 border-slate-700"
            }`}>
              {state.ledState ? "Enabled" : "Disabled"}
            </span>
          </div>

          {/* LED Visual */}
          <div className="h-36 bg-[#0A0A0B] rounded-lg border border-slate-800/90 flex flex-col items-center justify-center p-3">
            <div className={`w-12 h-12 rounded-full border-2 transition-all duration-300 flex items-center justify-center ${
              state.ledState 
                ? "bg-emerald-500 border-emerald-300 shadow-[0_0_30px_rgba(16,185,129,0.8)] text-slate-950" 
                : "bg-[#16171D] border-slate-700 text-slate-600"
            }`}>
              <Lightbulb className={`w-6 h-6 ${state.ledState ? "animate-pulse" : ""}`} />
            </div>

            <div className="mt-3 text-[11px] font-mono text-slate-400 text-center">
              {state.ledState ? "LED Illuminating Area" : "LED Standby / Off"}
            </div>
          </div>

          {/* LED & Sentinel Actions */}
          <div className="grid grid-cols-2 gap-2 mt-3">
            <button
              onClick={() => onSendCommand(state.ledState ? "LEDOFF" : "LEDON")}
              className={`py-1.5 px-3 rounded-lg text-xs font-mono font-medium border transition-colors flex items-center justify-center gap-1.5 ${
                state.ledState
                  ? "bg-emerald-950/40 text-emerald-300 border-emerald-800/60 hover:bg-emerald-900/60"
                  : "bg-[#1C1D24] text-slate-300 border-slate-700 hover:bg-slate-800"
              }`}
            >
              <Lightbulb className="w-3 h-3" /> {state.ledState ? "LED OFF" : "LED ON"}
            </button>

            <button
              onClick={onToggleSentinel}
              className={`py-1.5 px-3 rounded-lg text-xs font-mono font-medium border transition-colors flex items-center justify-center gap-1.5 ${
                state.sentinelActive
                  ? "bg-red-950/40 text-red-300 border-red-800/60 hover:bg-red-900/60"
                  : "bg-cyan-950/50 text-cyan-300 border-cyan-800/60 hover:bg-cyan-900/60"
              }`}
            >
              <Shield className="w-3 h-3" /> {state.sentinelActive ? "STOP SENTINEL" : "START SENTINEL"}
            </button>
          </div>

        </div>

      </div>

    </div>
  );
};
