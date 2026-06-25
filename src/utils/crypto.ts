/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Web Crypto API AES-256-GCM Encryption / Decryption Utilities
 * Uses PBKDF2 for key derivation with 100,000 iterations of SHA-256.
 *
 * File structure of a locked file:
 * [SALT - 16 bytes] [IV - 12 bytes] [CIPHERTEXT - remaining bytes]
 */

const SALT_SIZE = 16;
const IV_SIZE = 12;
const PBKDF2_ITERATIONS = 100000;

/**
 * Derives an AES-256-GCM key from a plaintext password and a salt.
 */
async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const passwordBuffer = encoder.encode(password);

  // Import password as base key material
  const baseKey = await window.crypto.subtle.importKey(
    "raw",
    passwordBuffer,
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  // Derive the 256-bit AES-GCM key
  return window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/**
 * Encrypts an ArrayBuffer with AES-256-GCM using the provided password.
 */
export async function encryptData(data: ArrayBuffer, password: string): Promise<Blob> {
  // Generate random salt and IV
  const salt = window.crypto.getRandomValues(new Uint8Array(SALT_SIZE));
  const iv = window.crypto.getRandomValues(new Uint8Array(IV_SIZE));

  // Derive the cryptographic key
  const key = await deriveKey(password, salt);

  // Encrypt the actual payload
  const ciphertext = await window.crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: iv,
    },
    key,
    data
  );

  // Assemble the file structure: [salt (16)] [iv (12)] [ciphertext]
  const resultBuffer = new Uint8Array(SALT_SIZE + IV_SIZE + ciphertext.byteLength);
  resultBuffer.set(salt, 0);
  resultBuffer.set(iv, SALT_SIZE);
  resultBuffer.set(new Uint8Array(ciphertext), SALT_SIZE + IV_SIZE);

  return new Blob([resultBuffer], { type: "application/octet-stream" });
}

/**
 * Decrypts an encrypted Blob with AES-256-GCM using the provided password.
 * Throws an error if decryption fails (e.g., incorrect password or tampered data).
 */
export async function decryptData(encryptedData: ArrayBuffer, password: string): Promise<ArrayBuffer> {
  if (encryptedData.byteLength < SALT_SIZE + IV_SIZE) {
    throw new Error("Invalid file format: File too short.");
  }

  // Extract salt and IV from the file prefix
  const salt = new Uint8Array(encryptedData, 0, SALT_SIZE);
  const iv = new Uint8Array(encryptedData, SALT_SIZE, IV_SIZE);
  const ciphertext = new Uint8Array(encryptedData, SALT_SIZE + IV_SIZE);

  // Derive the key using the extracted salt and password
  const key = await deriveKey(password, salt);

  // Decrypt the ciphertext
  return window.crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: iv,
    },
    key,
    ciphertext
  );
}
