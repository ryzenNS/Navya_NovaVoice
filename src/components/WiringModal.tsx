import React from "react";
import { X, Cpu, Zap, Radio, Shield, Lightbulb } from "lucide-react";

interface WiringModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WiringModal: React.FC<WiringModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A0A0B]/85 backdrop-blur-md animate-fade-in">
      <div className="bg-[#0F1014] border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative overflow-hidden text-slate-100">
        
        {/* Modal Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-[#1C1D24] text-slate-400 hover:text-slate-100 border border-slate-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5 border-b border-slate-800 pb-4">
          <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.2)]">
            <Cpu className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold font-mono tracking-tight text-white">Arduino UNO Pinout & Wiring Map</h2>
            <p className="text-xs text-slate-400">Physical Hardware Connection Reference for NovaVoice Demo</p>
          </div>
        </div>

        {/* Pinout Table */}
        <div className="space-y-4 font-mono text-xs">
          <div className="bg-[#0A0A0B] rounded-xl p-4 border border-slate-800 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500 uppercase text-[10px] tracking-wider">
                  <th className="py-2 px-3">Arduino Pin</th>
                  <th className="py-2 px-3">Hardware Device</th>
                  <th className="py-2 px-3">Device Pin</th>
                  <th className="py-2 px-3">Function</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                <tr>
                  <td className="py-2.5 px-3 font-bold text-cyan-400">Digital Pin 6</td>
                  <td className="py-2.5 px-3">HC-SR04 Ultrasonic</td>
                  <td className="py-2.5 px-3 text-cyan-300">Trig Pin</td>
                  <td className="py-2.5 px-3 text-slate-400">Sends 10µs ultrasonic trigger pulse</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-bold text-cyan-400">Digital Pin 7</td>
                  <td className="py-2.5 px-3">HC-SR04 Ultrasonic</td>
                  <td className="py-2.5 px-3 text-cyan-300">Echo Pin</td>
                  <td className="py-2.5 px-3 text-slate-400">Measures bounce-back duration pulse</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-bold text-emerald-400">Digital Pin 9</td>
                  <td className="py-2.5 px-3">SG90 Servo Motor</td>
                  <td className="py-2.5 px-3 text-emerald-300">Signal (Yellow)</td>
                  <td className="py-2.5 px-3 text-slate-400">PWM Gate angle control (0°-90°)</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-bold text-amber-400">Digital Pin 13</td>
                  <td className="py-2.5 px-3">LED Sentinel</td>
                  <td className="py-2.5 px-3 text-amber-300">Anode (+) via 220Ω</td>
                  <td className="py-2.5 px-3 text-slate-400">Visual indicator & warning light</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-bold text-red-400">5V Power</td>
                  <td className="py-2.5 px-3">HC-SR04 + Servo</td>
                  <td className="py-2.5 px-3 text-red-300">VCC (+5V)</td>
                  <td className="py-2.5 px-3 text-slate-400">5V Power Rail</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-bold text-slate-400">GND Ground</td>
                  <td className="py-2.5 px-3">All Modules</td>
                  <td className="py-2.5 px-3 text-slate-300">GND (-)</td>
                  <td className="py-2.5 px-3 text-slate-400">Common Ground Bus</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="bg-[#0A0A0B] p-4 rounded-xl border border-slate-800 text-slate-300 space-y-2">
            <h3 className="font-bold text-cyan-400 flex items-center gap-1.5 text-xs">
              <Zap className="w-4 h-4" /> USB Serial Communication Protocol
            </h3>
            <p className="text-slate-400 text-xs leading-relaxed">
              Plug the Arduino UNO into your computer via USB. Python's <code className="text-cyan-300 font-bold">pyserial</code> engine connects at 9600 Baud. Text strings like <code className="text-emerald-400">OPEN</code>, <code className="text-emerald-400">CLOSE</code>, and <code className="text-amber-400">START</code> control physical hardware in real time.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold font-mono rounded-xl transition-all shadow-[0_0_12px_rgba(6,182,212,0.4)]"
          >
            Acknowledge & Close
          </button>
        </div>

      </div>
    </div>
  );
};
