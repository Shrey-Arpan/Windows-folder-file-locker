/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Download, FileDown, Terminal, Eye, EyeOff, ShieldCheck, Cpu } from "lucide-react";
import { POWERSHELL_SCRIPT } from "../utils/psScript";

export default function ScriptExporter() {
  const [showScript, setShowScript] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleDownload = () => {
    const blob = new Blob([POWERSHELL_SCRIPT], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "SecureFolderLocker.ps1";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(POWERSHELL_SCRIPT);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div id="script-exporter-container" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs">
      <div id="script-header" className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div id="script-badge" className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-900/40 mb-2">
            <Cpu className="w-3 h-3" /> Desktop Companion Engine
          </div>
          <h3 id="script-title" className="text-lg font-bold text-slate-800 dark:text-slate-100">
            Windows Native Secure Folder Locker (.ps1)
          </h3>
          <p id="script-desc" className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Want to secure directories directly on your hard drive? Generate your personalized, open-source PowerShell script that performs high-strength offline AES-256-CBC encryption via native .NET frameworks. Zero third-party installers required.
          </p>
        </div>

        <button
          id="btn-download-ps1"
          onClick={handleDownload}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-xs shrink-0 cursor-pointer"
        >
          <FileDown className="w-4 h-4" /> Download .ps1 Script
        </button>
      </div>

      <div id="quick-instructions" className="bg-slate-50 dark:bg-slate-950 rounded-lg p-4 border border-slate-100 dark:border-slate-900/50 mb-4">
        <h4 id="instr-title" className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
          <Terminal className="w-4 h-4 text-slate-500" /> How to use on your Windows PC:
        </h4>
        <ol id="instr-list" className="list-decimal list-inside text-xs text-slate-600 dark:text-slate-400 space-y-2 mt-2">
          <li>Download the <strong>SecureFolderLocker.ps1</strong> script file using the button above.</li>
          <li>Right-click the script file and select <strong>"Run with PowerShell"</strong>.</li>
          <li>Choose Option <strong>1</strong> to lock a folder (compressing and encrypting it to a secured <code className="bg-slate-200 dark:bg-slate-800 px-1 py-0.5 rounded font-mono text-pink-600 dark:text-pink-400">.locked</code> file container).</li>
          <li>Choose Option <strong>2</strong> and enter the matching password to instantly restore your secure folder archives locally.</li>
        </ol>
      </div>

      <div id="script-peek-section">
        <button
          id="btn-toggle-script"
          onClick={() => setShowScript(!showScript)}
          className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
        >
          {showScript ? (
            <>
              <EyeOff className="w-3.5 h-3.5" /> Hide Source Code Codebase
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5" /> View Cryptographic Script Source
            </>
          )}
        </button>

        {showScript && (
          <div id="script-codeblock" className="mt-3 relative bg-slate-950 rounded-lg overflow-hidden border border-slate-800">
            <div id="script-toolbar" className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800">
              <span id="script-file-label" className="text-xs font-mono text-slate-400">SecureFolderLocker.ps1</span>
              <button
                id="btn-copy-ps1"
                onClick={handleCopy}
                className="text-xs text-slate-400 hover:text-slate-200 font-medium px-2 py-1 rounded hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {copied ? "Copied!" : "Copy Code"}
              </button>
            </div>
            <pre id="script-pre" className="p-4 overflow-x-auto text-[11px] font-mono text-emerald-400 max-h-96 leading-relaxed">
              <code>{POWERSHELL_SCRIPT}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
