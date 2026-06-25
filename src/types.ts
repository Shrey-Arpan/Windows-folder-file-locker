/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface LogEntry {
  id: string;
  timestamp: Date;
  type: "info" | "success" | "error" | "warning";
  message: string;
}

export interface FolderVault {
  id: string;
  name: string;
  originalSize: number;
  encryptedSize: number;
  encryptedBlob: Blob;
  createdAt: Date;
  fileCount: number;
}
