/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { FolderVault } from "../types";
import { Lock, FileKey2, Eye, Trash2, KeyRound, Download, Calendar, FolderCheck, HardDrive, X } from "lucide-react";

interface VaultListProps {
  vaults: FolderVault[];
  onDecryptVault: (vault: FolderVault, password: string) => void;
  onRemoveVault: (id: string) => void;
}

export default function VaultList({ vaults, onDecryptVault, onRemoveVault }: VaultListProps) {
  const [selectedVault, setSelectedVault] = useState<FolderVault | null>(null);
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isDecrypting, setIsDecrypting] = useState(false);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const handleDecryptClick = (vault: FolderVault) => {
    setSelectedVault(vault);
    setPassword("");
    setErrorMsg("");
  };

  const handleConfirmDecrypt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVault || !password) return;

    setIsDecrypting(true);
    setErrorMsg("");

    try {
      await onDecryptVault(selectedVault, password);
      setSelectedVault(null);
      setPassword("");
    } catch (err: any) {
      setErrorMsg(err?.message || "Invalid password or corrupted vault file.");
    } finally {
      setIsDecrypting(false);
    }
  };

  return (
    <div id="vault-list-root" className="space-y-4">
      <div id="vaults-header" className="flex items-center justify-between">
        <h3 id="vaults-title" className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <HardDrive className="w-5 h-5 text-emerald-500" /> Active Secured Vaults ({vaults.length})
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">Stored temporarily in browser sandbox</p>
      </div>

      {vaults.length === 0 ? (
        <div id="vault-list-empty" className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-8 text-center border border-dashed border-slate-200 dark:border-slate-800">
          <div id="empty-icon-wrap" className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3">
            <Lock className="w-6 h-6 text-slate-400" />
          </div>
          <p id="empty-main-text" className="text-sm font-medium text-slate-700 dark:text-slate-300">No folders secured in this session yet</p>
          <p id="empty-sub-text" className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Upload or drag-and-drop a directory to generate an encrypted AES-256 package.
          </p>
        </div>
      ) : (
        <div id="vault-grid" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {vaults.map((vault) => (
            <div
              id={`vault-card-${vault.id}`}
              key={vault.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-emerald-400 dark:hover:border-emerald-600 transition-all shadow-xs flex flex-col justify-between"
            >
              <div id="vault-meta">
                <div id="vault-top" className="flex items-start justify-between gap-2 mb-3">
                  <div id="vault-icon-wrap" className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg text-emerald-600 dark:text-emerald-400 shrink-0">
                    <FileKey2 className="w-6 h-6" />
                  </div>
                  <button
                    id={`btn-remove-vault-${vault.id}`}
                    onClick={() => onRemoveVault(vault.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-slate-50 dark:hover:bg-slate-800/60 rounded-lg transition-colors cursor-pointer"
                    title="Delete permanently from session"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <h4 id={`vault-name-${vault.id}`} className="font-bold text-slate-800 dark:text-slate-100 break-all text-sm">
                  {vault.name}.locked
                </h4>

                <div id="vault-stats" className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Decrypted Size</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">{formatBytes(vault.originalSize)}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Encrypted Vault</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">{formatBytes(vault.encryptedSize)}</span>
                  </div>
                  <div className="flex flex-col mt-1">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Files Locked</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">{vault.fileCount} {vault.fileCount === 1 ? 'file' : 'files'}</span>
                  </div>
                  <div className="flex flex-col mt-1">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Secured At</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" /> {vault.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              </div>

              <div id="vault-actions" className="mt-5 flex gap-2">
                <button
                  id={`btn-decrypt-${vault.id}`}
                  onClick={() => handleDecryptClick(vault)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" /> Unlock & Extract
                </button>
                <a
                  id={`btn-download-vault-file-${vault.id}`}
                  href={URL.createObjectURL(vault.encryptedBlob)}
                  download={`${vault.name}.locked`}
                  className="flex items-center justify-center p-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300 transition-colors"
                  title="Download .locked archive file"
                >
                  <Download className="w-4 h-4" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Decryption/Unlock Modal */}
      {selectedVault && (
        <div id="decrypt-modal-overlay" className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div id="decrypt-modal-card" className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden shadow-xl animate-scale-up">
            <div id="modal-header" className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-100 dark:border-slate-900 flex items-center justify-between">
              <h4 id="modal-title" className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-emerald-500" /> Unlock Secured Vault
              </h4>
              <button
                id="btn-close-modal"
                onClick={() => setSelectedVault(null)}
                className="p-1 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form id="decrypt-form" onSubmit={handleConfirmDecrypt} className="p-6 space-y-4">
              <div id="modal-vault-brief" className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-lg border border-slate-100 dark:border-slate-900 text-xs text-slate-600 dark:text-slate-400">
                <p id="modal-vault-name" className="font-bold text-slate-700 dark:text-slate-300 break-all mb-1">{selectedVault.name}.locked</p>
                <p id="modal-vault-files">{selectedVault.fileCount} archived files • {formatBytes(selectedVault.encryptedSize)} encrypted volume</p>
              </div>

              <div>
                <label id="lbl-decrypt-pass" htmlFor="decrypt-password-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
                  Enter Password
                </label>
                <input
                  id="decrypt-password-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password set during folder locking"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm outline-none transition-all"
                  autoFocus
                  required
                />
              </div>

              {errorMsg && (
                <div id="decrypt-error" className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 text-xs text-rose-600 dark:text-rose-400 rounded-lg">
                  {errorMsg}
                </div>
              )}

              <div id="modal-footer" className="flex justify-end gap-3 pt-2">
                <button
                  id="btn-modal-cancel"
                  type="button"
                  onClick={() => setSelectedVault(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-modal-submit"
                  type="submit"
                  disabled={isDecrypting}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs shadow-sm flex items-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {isDecrypting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Decrypting...
                    </>
                  ) : (
                    <>
                      <FolderCheck className="w-4 h-4" /> Decrypt & Extract
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
