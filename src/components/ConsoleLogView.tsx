/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { LogEntry } from "../types";
import { Terminal, Trash2, Info, CheckCircle2, AlertTriangle, AlertOctagon } from "lucide-react";

interface ConsoleLogViewProps {
  logs: LogEntry[];
  onClearLogs: () => void;
}

export default function ConsoleLogView({ logs, onClearLogs }: ConsoleLogViewProps) {
  const getLogIcon = (type: LogEntry["type"]) => {
    switch (type) {
      case "success":
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />;
      case "error":
        return <AlertOctagon className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />;
      case "warning":
        return <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />;
      default:
        return <Info className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />;
    }
  };

  return (
    <div id="console-logs-root" className="bg-slate-950 rounded-xl overflow-hidden border border-slate-800 shadow-lg flex flex-col h-64">
      <div id="console-header" className="flex items-center justify-between px-4 py-2.5 bg-slate-900 border-b border-slate-800">
        <div id="console-title" className="flex items-center gap-2 text-xs font-semibold text-slate-300 font-mono">
          <Terminal className="w-4 h-4 text-emerald-500 animate-pulse" /> SECURITY OPERATION LOGS
        </div>
        
        {logs.length > 0 && (
          <button
            id="btn-clear-logs"
            onClick={onClearLogs}
            className="text-[11px] text-slate-400 hover:text-rose-400 flex items-center gap-1 hover:bg-slate-800 px-2 py-1 rounded transition-colors cursor-pointer"
          >
            <Trash2 className="w-3 h-3" /> Clear Console
          </button>
        )}
      </div>

      <div id="console-body" className="p-4 overflow-y-auto font-mono text-[11px] space-y-2 flex-1 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
        {logs.length === 0 ? (
          <div id="console-empty" className="h-full flex items-center justify-center text-slate-600 italic">
            Waiting for encryption or decryption operations...
          </div>
        ) : (
          logs.map((log) => (
            <div id={`log-entry-${log.id}`} key={log.id} className="flex gap-2 items-start leading-relaxed text-slate-300 hover:bg-slate-900/30 py-0.5 rounded px-1">
              <span className="text-slate-600 shrink-0">
                [{log.timestamp.toLocaleTimeString()}]
              </span>
              {getLogIcon(log.type)}
              <span className={`flex-1 ${
                log.type === "success" 
                  ? "text-emerald-400" 
                  : log.type === "error" 
                  ? "text-rose-400" 
                  : log.type === "warning" 
                  ? "text-amber-400" 
                  : "text-slate-300"
              }`}>
                {log.message}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
