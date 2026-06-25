/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  FolderUp, 
  ShieldCheck, 
  HardDrive, 
  Lock, 
  Unlock, 
  Download, 
  Terminal, 
  KeyRound, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  FolderLock, 
  Info, 
  RefreshCw,
  FolderOpen
} from "lucide-react";
import JSZip from "jszip";
import { FolderVault, LogEntry } from "./types";
import { encryptData, decryptData } from "./utils/crypto";
import FolderUploadZone from "./components/FolderUploadZone";
import VaultList from "./components/VaultList";
import ConsoleLogView from "./components/ConsoleLogView";
import ScriptExporter from "./components/ScriptExporter";

export default function App() {
  const [vaults, setVaults] = useState<FolderVault[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  
  // Pending folder loaded from input/drop
  const [pendingFolder, setPendingFolder] = useState<{
    name: string;
    files: { path: string; file: File }[];
  } | null>(null);

  // Password for new locking
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLocking, setIsLocking] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const addLog = (message: string, type: LogEntry["type"] = "info") => {
    const newLog: LogEntry = {
      id: Math.random().toString(36).substring(7),
      timestamp: new Date(),
      type,
      message,
    };
    setLogs((prev) => [newLog, ...prev]);
  };

  const handleFilesLoaded = (files: { path: string; file: File }[], folderName: string) => {
    setPendingFolder({
      name: folderName,
      files,
    });
    setPassword("");
    setConfirmPassword("");
    setErrorMessage("");
    addLog(`Ready to lock folder "${folderName}" with ${files.length} items.`, "info");
  };

  const clearPendingFolder = () => {
    setPendingFolder(null);
    setPassword("");
    setConfirmPassword("");
    setErrorMessage("");
    addLog("Folder selection cleared.", "info");
  };

  const handleLockFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingFolder || !password) return;

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match!");
      addLog("Encryption aborted: Password confirmation mismatched.", "warning");
      return;
    }

    if (password.length < 4) {
      setErrorMessage("Password must be at least 4 characters long.");
      addLog("Encryption aborted: Password too simple.", "warning");
      return;
    }

    setIsLocking(true);
    setErrorMessage("");
    addLog(`Initiating folder archive & compression for "${pendingFolder.name}"...`, "info");

    try {
      // 1. Compile files into a zip archive in the browser
      const zip = new JSZip();
      let totalSize = 0;

      for (const item of pendingFolder.files) {
        // Compute path and read file contents
        zip.file(item.path, item.file);
        totalSize += item.file.size;
      }

      addLog(`Generating secure browser-side compression archive...`, "info");
      const zipBlob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: { level: 6 },
      });

      addLog(`Archive generated successfully (${(totalSize / (1024 * 1024)).toFixed(2)} MB).`, "success");
      addLog(`Deriving cryptographic key & encrypting with AES-256-GCM...`, "info");

      // 2. Encrypt the raw zip binary data with AES-256-GCM using Web Crypto API
      const arrayBuffer = await zipBlob.arrayBuffer();
      const encryptedBlob = await encryptData(arrayBuffer, password);

      addLog(`Folder fully secured using AES-256-GCM with PBKDF2 standard!`, "success");

      // 3. Create a new vault in session state
      const newVault: FolderVault = {
        id: Math.random().toString(36).substring(7),
        name: pendingFolder.name,
        originalSize: totalSize,
        encryptedSize: encryptedBlob.size,
        encryptedBlob,
        createdAt: new Date(),
        fileCount: pendingFolder.files.length,
      };

      setVaults((prev) => [newVault, ...prev]);
      setPendingFolder(null);
      setPassword("");
      setConfirmPassword("");

    } catch (err: any) {
      const msg = err?.message || err || "Unknown error";
      setErrorMessage(`Securing process failed: ${msg}`);
      addLog(`Error securing folder: ${msg}`, "error");
    } finally {
      setIsLocking(false);
    }
  };

  const handleDecryptVault = async (vault: FolderVault, decryptPassword: string) => {
    addLog(`Decrypting folder vault "${vault.name}.locked"...`, "info");

    try {
      // 1. Read encrypted bytes from Blob
      const encryptedArrayBuffer = await vault.encryptedBlob.arrayBuffer();

      // 2. Decrypt using AES-256-GCM
      const decryptedArrayBuffer = await decryptData(encryptedArrayBuffer, decryptPassword);
      addLog(`Decryption handshake successful! Reconstructing directory archive...`, "success");

      // 3. Read the decrypted zip archive
      const zip = new JSZip();
      const unzipped = await zip.loadAsync(decryptedArrayBuffer);
      
      addLog(`Extracting file tree from secure vault...`, "info");

      // We trigger downloads of files, or present them.
      // Since it's a folder, downloading them one-by-one is tedious.
      // We package them into a regular ZIP file which represents the folder, ready to be extracted by the user.
      const rawZipBlob = new Blob([decryptedArrayBuffer], { type: "application/zip" });
      const downloadUrl = URL.createObjectURL(rawZipBlob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `${vault.name}_unlocked.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(downloadUrl);

      addLog(`Successfully extracted and downloaded folder archive: ${vault.name}_unlocked.zip`, "success");
    } catch (err: any) {
      addLog(`Failed to decrypt folder vault: Incorrect password or corrupted payload.`, "error");
      throw new Error("Failed to decrypt folder: Ensure password is correct.");
    }
  };

  const handleRemoveVault = (id: string) => {
    const target = vaults.find((v) => v.id === id);
    if (target) {
      setVaults((prev) => prev.filter((v) => v.id !== id));
      addLog(`Secure vault "${target.name}.locked" discarded from browser session storage.`, "info");
    }
  };

  const handleClearLogs = () => {
    setLogs([]);
  };

  return (
    <div id="app-root-container" className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans transition-colors duration-200">
      
      {/* Upper Navigation / Status Banner */}
      <header id="app-header-nav" className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
        <div id="header-container" className="max-w-6xl mx-auto px-4 md:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div id="header-logo-group" className="flex items-center gap-3">
            <div id="logo-icon-wrap" className="p-2.5 bg-emerald-600 rounded-xl text-white shadow-md shadow-emerald-500/20">
              <FolderLock id="logo-icon" className="w-6 h-6" />
            </div>
            <div>
              <h1 id="header-brand-title" className="text-xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100 flex items-center gap-2">
                Aegis Folder Locker <span className="text-xs bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-400 font-bold px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-900/40">AES-256</span>
              </h1>
              <p id="header-brand-tagline" className="text-xs text-slate-500 dark:text-slate-400">
                Zero-Knowledge Web-to-Desktop Folder Vault & Encryption
              </p>
            </div>
          </div>

          <div id="security-assurance-banner" className="flex items-center gap-2 text-xs bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 px-3.5 py-1.5 rounded-full border border-emerald-100 dark:border-emerald-900/40">
            <ShieldCheck id="assurance-icon" className="w-4 h-4 text-emerald-500" />
            <span>Local Encryption Handled Entirely Serverless in Sandbox</span>
          </div>
        </div>
      </header>

      {/* Main Container Grid */}
      <main id="main-content-grid" className="max-w-6xl w-full mx-auto px-4 md:px-8 py-8 flex-1 space-y-8">
        
        {/* Conceptual Alert Context */}
        <div id="intro-card" className="bg-gradient-to-r from-emerald-900 via-teal-950 to-slate-950 rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 border border-emerald-800/40">
          <div className="space-y-2">
            <h2 id="intro-card-title" className="text-lg md:text-xl font-bold tracking-tight text-white flex items-center gap-2">
              Secure Files & Folders Seamlessly
            </h2>
            <p id="intro-card-desc" className="text-sm text-emerald-200/80 max-w-2xl leading-relaxed">
              This applet provides two powerful secure modes: lock directories **entirely in your browser sandbox** with military-grade AES-256-GCM, or export a custom **Windows native PowerShell tool** to lock direct filesystem hard drive directories locally on your PC.
            </p>
          </div>
          <div id="intro-shield" className="p-4 bg-emerald-800/30 border border-emerald-500/30 rounded-xl flex items-center justify-center shrink-0">
            <ShieldCheck className="w-12 h-12 text-emerald-400" />
          </div>
        </div>

        {/* Dashboard Panels */}
        <div id="dashboard-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Panel: Upload Zone & Setup Vault (Lock Folder) */}
          <section id="panel-left" className="lg:col-span-7 space-y-6">
            <div id="encryption-card" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
              <h2 id="encryption-panel-title" className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
                <Lock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /> Lock a Folder
              </h2>

              {!pendingFolder ? (
                <FolderUploadZone onFilesLoaded={handleFilesLoaded} onLog={addLog} />
              ) : (
                <div id="pending-folder-section" className="space-y-5 animate-fade-in">
                  <div id="pending-card" className="bg-emerald-50/50 dark:bg-emerald-950/10 border border-emerald-200 dark:border-emerald-900/50 rounded-xl p-5">
                    <div id="pending-details" className="flex items-start justify-between gap-4">
                      <div className="flex gap-3 items-center">
                        <div className="p-2.5 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg text-emerald-700 dark:text-emerald-300">
                          <FolderOpen className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 id="pending-folder-name" className="font-bold text-slate-800 dark:text-slate-100 break-all text-sm">
                            {pendingFolder.name}
                          </h3>
                          <p id="pending-folder-stats" className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {pendingFolder.files.length} indexed files ready for AES-256 locking.
                          </p>
                        </div>
                      </div>
                      
                      <button
                        id="btn-clear-pending"
                        onClick={clearPendingFolder}
                        className="text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>

                    <div id="pending-files-preview" className="mt-4 max-h-32 overflow-y-auto bg-white dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800/80 p-2 text-xs font-mono text-slate-500 dark:text-slate-400 space-y-1">
                      {pendingFolder.files.slice(0, 15).map((f, idx) => (
                        <div id={`file-preview-line-${idx}`} key={idx} className="flex justify-between items-center px-2 py-0.5 hover:bg-slate-50 dark:hover:bg-slate-900 rounded">
                          <span className="truncate max-w-[240px] md:max-w-md">{f.path}</span>
                          <span className="shrink-0 text-[10px] text-slate-400">{(f.file.size / 1024).toFixed(1)} KB</span>
                        </div>
                      ))}
                      {pendingFolder.files.length > 15 && (
                        <p className="text-center text-[10px] text-slate-400 italic pt-1 border-t border-slate-100 dark:border-slate-900 mt-1">
                          + {pendingFolder.files.length - 15} more files inside
                        </p>
                      )}
                    </div>
                  </div>

                  <form id="encryption-form" onSubmit={handleLockFolder} className="space-y-4">
                    <div id="password-form-grid" className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label id="lbl-encrypt-pass" htmlFor="encrypt-pass-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
                          Lock Password
                        </label>
                        <input
                          id="encrypt-pass-input"
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Create secure password"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm outline-none transition-all"
                          required
                        />
                      </div>

                      <div>
                        <label id="lbl-encrypt-confirm" htmlFor="encrypt-confirm-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
                          Confirm Password
                        </label>
                        <input
                          id="encrypt-confirm-input"
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm outline-none transition-all"
                          required
                        />
                      </div>
                    </div>

                    {errorMessage && (
                      <div id="encrypt-error-alert" className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 text-xs text-rose-600 dark:text-rose-400 rounded-lg">
                        {errorMessage}
                      </div>
                    )}

                    <div id="encryption-tip" className="flex items-start gap-2.5 bg-amber-50 dark:bg-amber-950/20 p-3.5 rounded-lg border border-amber-100 dark:border-amber-900/40 text-xs text-amber-800 dark:text-amber-300">
                      <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <p>
                        <strong>Zero-Knowledge Policy:</strong> Cryptographic keys are generated client-side from your password. Your password never leaves this browser. If you lose this password, your secured folder data <strong>cannot be recovered</strong>.
                      </p>
                    </div>

                    <div id="form-actions" className="flex gap-3 justify-end pt-2">
                      <button
                        id="btn-encrypt-cancel"
                        type="button"
                        onClick={clearPendingFolder}
                        className="px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        id="btn-encrypt-submit"
                        type="submit"
                        disabled={isLocking}
                        className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-sm shadow-md transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                      >
                        {isLocking ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            Locking...
                          </>
                        ) : (
                          <>
                            <Lock className="w-4 h-4" /> Secure & Lock Folder
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* Script Companion section inside Left panel */}
            <div className="mt-8">
              <ScriptExporter />
            </div>
          </section>

          {/* Right Panel: Vaults & Activity log console */}
          <section id="panel-right" className="lg:col-span-5 space-y-6">
            
            {/* Vault List */}
            <div id="vaults-section-wrapper" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
              <VaultList
                vaults={vaults}
                onDecryptVault={handleDecryptVault}
                onRemoveVault={handleRemoveVault}
              />
            </div>

            {/* Console Log view */}
            <ConsoleLogView logs={logs} onClearLogs={handleClearLogs} />

            {/* Educational / Cryptography overview section */}
            <div id="edu-card" className="bg-slate-100 dark:bg-slate-900/40 rounded-xl p-5 border border-slate-200 dark:border-slate-800/60">
              <h3 id="edu-title" className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                Technical Security Standard
              </h3>
              <ul id="edu-bullets" className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
                <li className="flex gap-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span><strong>PBKDF2 SHA-256 Key Derivation:</strong> Converts your password to a robust 256-bit binary key with 100,000 algorithmic cycles for optimal brute-force defense.</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span><strong>AES-256-GCM authenticated Encryption:</strong> Standard used in the browser ensures absolute confidentiality and integrity check so files cannot be altered without failing decryption.</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span><strong>Secure local-only execution:</strong> No servers, cloud logins, or background telemetry. Data processing occurs directly inside the memory layer of your web agent runtime sandbox.</span>
                </li>
              </ul>
            </div>

          </section>
        </div>
      </main>

      {/* Persistent Footer */}
      <footer id="app-footer" className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-6 mt-12 transition-colors">
        <div id="footer-container" className="max-w-6xl mx-auto px-4 md:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>© 2026 Aegis Cryptographic Suite. Secure & open-source.</p>
          <div className="flex gap-4">
            <span>Standard: AES-GCM-256</span>
            <span>Iterative: 100K PBKDF2</span>
            <span>Platform: Web & Windows</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
