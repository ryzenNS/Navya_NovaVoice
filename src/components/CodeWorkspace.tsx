import React, { useState } from "react";
import { PROJECT_CODE_FILES } from "../data/codeFiles";
import { CodeFile } from "../types";
import { FileCode, Copy, Check, Download, Folder, FileText, ChevronRight, Terminal } from "lucide-react";

export const CodeWorkspace: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<CodeFile>(PROJECT_CODE_FILES[0]);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadFile = () => {
    const element = document.createElement("a");
    const file = new Blob([selectedFile.content], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = selectedFile.filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="bg-[#0F1014] rounded-2xl border border-slate-800 shadow-2xl overflow-hidden flex flex-col md:flex-row h-[600px]">
      
      {/* File Navigation Tree Sidebar */}
      <div className="w-full md:w-64 bg-[#0A0A0B] border-b md:border-b-0 md:border-r border-slate-800 p-4 flex flex-col shrink-0">
        <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-800">
          <Folder className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold font-mono text-slate-300 tracking-wider uppercase">PROJECT FILES</span>
        </div>

        <div className="space-y-1 overflow-y-auto flex-1 pr-1">
          {PROJECT_CODE_FILES.map((file) => {
            const isSelected = file.path === selectedFile.path;
            const isArduino = file.filename.endsWith(".ino");
            const isPython = file.filename.endsWith(".py");

            return (
              <button
                key={file.path}
                onClick={() => setSelectedFile(file)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-mono transition-all flex items-center justify-between group ${
                  isSelected
                    ? "bg-cyan-950/60 text-cyan-300 border border-cyan-800/60 font-bold shadow-[0_0_8px_rgba(6,182,212,0.2)]"
                    : "text-slate-400 hover:text-slate-200 hover:bg-[#16171D]"
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <FileCode className={`w-3.5 h-3.5 shrink-0 ${
                    isArduino ? "text-cyan-400" : isPython ? "text-emerald-400" : "text-slate-400"
                  }`} />
                  <span className="truncate">{file.filename}</span>
                </div>
                <ChevronRight className={`w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity ${
                  isSelected ? "opacity-100 text-cyan-400" : "text-slate-600"
                }`} />
              </button>
            );
          })}
        </div>

        <div className="pt-3 mt-3 border-t border-slate-800 text-[10px] font-mono text-slate-500 uppercase tracking-widest">
          <span>Python 3.12 | C++ Arduino</span>
        </div>
      </div>

      {/* Code Viewer Panel */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#0D0E12]">
        
        {/* File Header Bar */}
        <div className="px-5 py-3 bg-[#111216] border-b border-slate-800 flex items-center justify-between flex-wrap gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-cyan-400">{selectedFile.path}</span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{selectedFile.description}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-[#1C1D24] hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-cyan-400" />}
              <span>{copied ? "Copied!" : "Copy Code"}</span>
            </button>

            <button
              onClick={handleDownloadFile}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition-colors shadow-[0_0_10px_rgba(6,182,212,0.3)]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
          </div>
        </div>

        {/* Code Content View */}
        <div className="flex-1 p-5 overflow-auto font-mono text-xs text-slate-300 leading-relaxed bg-[#0A0A0B] select-text">
          <pre className="whitespace-pre">
            <code>{selectedFile.content}</code>
          </pre>
        </div>

      </div>

    </div>
  );
};
