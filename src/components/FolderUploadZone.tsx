/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from "react";
import { FolderUp, ShieldAlert, Upload, X, ShieldCheck } from "lucide-react";
import JSZip from "jszip";

interface FolderUploadZoneProps {
  onFilesLoaded: (files: { path: string; file: File }[], folderName: string) => void;
  onLog: (message: string, type: "info" | "success" | "error" | "warning") => void;
}

export default function FolderUploadZone({ onFilesLoaded, onLog }: FolderUploadZoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Parse files from directory upload event
  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setIsProcessing(true);
    onLog(`Scanning files from selected folder...`, "info");

    const loadedFiles: { path: string; file: File }[] = [];
    let detectedFolderName = "";

    // Convert FileList to array
    const fileArray = Array.from(fileList);

    for (const f of fileArray) {
      // Find the relative path of the file
      // If webkitRelativePath is available, use it. Otherwise fall back to the filename.
      const relativePath = f.webkitRelativePath || f.name;
      
      // Determine folder name from first path segment
      if (f.webkitRelativePath && !detectedFolderName) {
        const parts = f.webkitRelativePath.split("/");
        if (parts.length > 1) {
          detectedFolderName = parts[0];
        }
      }

      loadedFiles.push({
        path: relativePath,
        file: f,
      });
    }

    if (!detectedFolderName) {
      detectedFolderName = "Secure_Folder_Archive";
    }

    if (loadedFiles.length > 0) {
      onFilesLoaded(loadedFiles, detectedFolderName);
      onLog(`Successfully scanned ${loadedFiles.length} files from "${detectedFolderName}".`, "success");
    } else {
      onLog(`No valid files were found in the uploaded directory.`, "error");
    }
    setIsProcessing(false);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.items) {
      setIsProcessing(true);
      onLog("Processing dropped item...", "info");
      
      const items = Array.from(e.dataTransfer.items);
      const loadedFiles: { path: string; file: File }[] = [];
      let detectedFolderName = "";

      // Recursive helper to read directory entries using FileSystem API
      const traverseEntry = async (entry: FileSystemEntry, pathPrefix = ""): Promise<void> => {
        if (entry.isFile) {
          const fileEntry = entry as FileSystemFileEntry;
          return new Promise((resolve) => {
            fileEntry.file((file) => {
              loadedFiles.push({
                path: pathPrefix ? `${pathPrefix}/${file.name}` : file.name,
                file: file,
              });
              resolve();
            });
          });
        } else if (entry.isDirectory) {
          const dirEntry = entry as FileSystemDirectoryEntry;
          if (!detectedFolderName && !pathPrefix) {
            detectedFolderName = dirEntry.name;
          }
          const reader = dirEntry.createReader();
          
          const readAllEntries = async (): Promise<FileSystemEntry[]> => {
            let allEntries: FileSystemEntry[] = [];
            let results = await new Promise<FileSystemEntry[]>((resolve) => {
              reader.readEntries(resolve);
            });
            while (results.length > 0) {
              allEntries = allEntries.concat(results);
              results = await new Promise<FileSystemEntry[]>((resolve) => {
                reader.readEntries(resolve);
              });
            }
            return allEntries;
          };

          const children = await readAllEntries();
          const currentPrefix = pathPrefix ? `${pathPrefix}/${dirEntry.name}` : dirEntry.name;
          for (const child of children) {
            await traverseEntry(child, currentPrefix);
          }
        }
      };

      try {
        for (const item of items) {
          const entry = (item as any).webkitGetAsEntry();
          if (entry) {
            await traverseEntry(entry);
          }
        }

        if (loadedFiles.length > 0) {
          if (!detectedFolderName) {
            detectedFolderName = "Dropped_Folder";
          }
          onFilesLoaded(loadedFiles, detectedFolderName);
          onLog(`Loaded ${loadedFiles.length} files from dropped folder "${detectedFolderName}".`, "success");
        } else {
          onLog("Drop failed: Ensure you drop a folder or a set of files.", "error");
        }
      } catch (err: any) {
        onLog(`Failed to parse files: ${err?.message || err}`, "error");
      } finally {
        setIsProcessing(false);
      }
    } else {
      // Fallback for browsers with limited support
      handleFiles(e.dataTransfer.files);
    }
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div id="folder-upload-zone-wrapper" className="w-full">
      <input
        id="folder-input-element"
        type="file"
        ref={fileInputRef}
        onChange={(e) => handleFiles(e.target.files)}
        multiple
        className="hidden"
        /* @ts-ignore */
        webkitdirectory="true"
        directory="true"
      />

      <div
        id="folder-upload-dropzone"
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={triggerFileInput}
        className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 ${
          dragActive
            ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 shadow-inner"
            : "border-slate-300 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-600 bg-slate-50 dark:bg-slate-900/50"
        }`}
      >
        <div id="dropzone-icon-container" className="p-4 bg-emerald-100 dark:bg-emerald-950/40 rounded-full mb-4">
          <FolderUp id="dropzone-icon" className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
        </div>

        <h3 id="dropzone-title" className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-1">
          Select or Drop a Folder to Secure
        </h3>
        
        <p id="dropzone-subtitle" className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-4">
          Click to browse your desktop directories, or drag and drop your target folder directly here.
        </p>

        <div id="dropzone-badge-container" className="flex flex-wrap gap-2 justify-center">
          <span id="badge-client-side" className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 rounded-full border border-indigo-100 dark:border-indigo-900/50">
            <ShieldCheck className="w-3.5 h-3.5" /> Client-Side Cryptography
          </span>
          <span id="badge-aes" className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 rounded-full border border-emerald-100 dark:border-emerald-900/50">
            AES-256-GCM Locked
          </span>
        </div>

        {isProcessing && (
          <div id="dropzone-processing-overlay" className="absolute inset-0 bg-slate-900/40 dark:bg-black/60 rounded-xl flex flex-col items-center justify-center backdrop-blur-xs">
            <div id="processing-spinner" className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-2"></div>
            <p id="processing-text" className="text-sm font-medium text-white">Indexing directory contents...</p>
          </div>
        )}
      </div>
    </div>
  );
}
