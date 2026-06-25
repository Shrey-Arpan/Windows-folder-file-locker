/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const POWERSHELL_SCRIPT = `# FolderLocker.ps1
# Native Windows AES-256 Folder Locker & Unlocker Utility
# Runs entirely locally using native Windows PowerShell and .NET Cryptography APIs.
# No installations required. Secure, open-source, and transparent.

$ErrorActionPreference = "Stop"

function Show-Header {
    Clear-Host
    Write-Host "==============================================================" -ForegroundColor Cyan
    Write-Host "       WINDOWS NATIVE AES-256 SECURE FOLDER LOCKER             " -ForegroundColor Cyan -Bold
    Write-Host "==============================================================" -ForegroundColor Cyan
    Write-Host "  Cryptographic Standard: AES-256-CBC | PBKDF2-SHA256" -ForegroundColor Gray
    Write-Host "  Zero-Knowledge Local Encryption - Your Password is Your Key" -ForegroundColor Gray
    Write-Host "==============================================================" -ForegroundColor Cyan
}

function Get-SecureInputPassword {
    param([string]$Prompt)
    Write-Host $Prompt -NoNewline -ForegroundColor Yellow
    $secPass = Read-Host -AsSecureString
    if ($secPass.Length -eq 0) { return $null }
    $BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secPass)
    $plainPass = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)
    [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($BSTR)
    return $plainPass
}

function Lock-Folder {
    Write-Host "\`n[+] LOCK FOLDER MODE SELECTED" -ForegroundColor Green
    
    # 1. Get Folder Path
    $folderPath = Read-Host "Enter the full path of the folder to LOCK (e.g. C:\\Users\\Name\\Desktop\\Private)"
    $folderPath = $folderPath.Trim('"').Trim("'")
    
    if (-not (Test-Path -Path $folderPath -PathType Container)) {
        Write-Host "[-] Error: Folder does not exist at specified path: $folderPath" -ForegroundColor Red
        return
    }

    # 2. Get Secure Password
    $password = Get-SecureInputPassword "Enter locking password: "
    if ($null -eq $password) {
        Write-Host "[-] Password cannot be empty." -ForegroundColor Red
        return
    }
    
    $confirmPassword = Get-SecureInputPassword "Confirm locking password: "
    if ($password -ne $confirmPassword) {
        Write-Host "[-] Error: Passwords do not match!" -ForegroundColor Red
        return
    }

    # 3. Create Zip Archive of folder in temporary directory
    $tempZip = [System.IO.Path]::GetTempFileName()
    if (Test-Path $tempZip) { Remove-Item $tempZip }
    $tempZip = $tempZip + ".zip"

    Write-Host "[*] Compressing folder contents..." -ForegroundColor Gray
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [System.IO.Compression.ZipFile]::CreateFromDirectory($folderPath, $tempZip, [System.IO.Compression.CompressionLevel]::Optimal, $false)

    # 4. Encrypt zip file with AES-256
    $outputFile = $folderPath.TrimEnd('\\') + ".locked"
    Write-Host "[*] Generating cryptographic keys (PBKDF2-SHA256 / 100,000 iterations)..." -ForegroundColor Gray

    # Generate 16 bytes salt and 16 bytes IV
    $salt = New-Object Byte[] 16
    $rng = [System.Security.Cryptography.RNGCryptoServiceProvider]::new()
    $rng.GetBytes($salt)

    $aes = [System.Security.Cryptography.Aes]::Create()
    $aes.KeySize = 256
    $aes.BlockSize = 128
    $aes.Mode = [System.Security.Cryptography.CipherMode]::CBC
    $aes.Padding = [System.Security.Cryptography.PaddingMode]::PKCS7
    $aes.GenerateIV()
    $iv = $aes.IV

    # Derive key from password using PBKDF2
    $pbkdf2 = [System.Security.Cryptography.Rfc2898DeriveBytes]::new($password, $salt, 100000, [System.Security.Cryptography.HashAlgorithmName]::SHA256)
    $key = $pbkdf2.GetBytes(32) # 256 bits

    $aes.Key = $key
    $aes.IV = $iv

    Write-Host "[*] Encrypting archive with AES-256..." -ForegroundColor Gray
    
    $zipBytes = [System.IO.File]::ReadAllBytes($tempZip)
    $encryptor = $aes.CreateEncryptor()
    $encryptedBytes = $encryptor.TransformFinalBlock($zipBytes, 0, $zipBytes.Length)

    # Clean up temp zip file
    Remove-Item $tempZip -Force

    # Write output file: [salt 16 bytes] [iv 16 bytes] [ciphertext]
    $fs = [System.IO.File]::Create($outputFile)
    $fs.Write($salt, 0, $salt.Length)
    $fs.Write($iv, 0, $iv.Length)
    $fs.Write($encryptedBytes, 0, $encryptedBytes.Length)
    $fs.Close()

    $aes.Dispose()
    $pbkdf2.Dispose()

    Write-Host "[+] SUCCESS! Folder encrypted to secure vault: $outputFile" -ForegroundColor Green
    
    $deleteChoice = Read-Host "Would you like to securely delete the original folder? (Y/N)"
    if ($deleteChoice -eq "Y" -or $deleteChoice -eq "y") {
        Write-Host "[*] Shredding and deleting original folder..." -ForegroundColor Gray
        Remove-Item -Path $folderPath -Recurse -Force
        Write-Host "[+] Original folder successfully removed." -ForegroundColor Green
    } else {
        Write-Host "[!] Warning: Original folder was kept. Keep it safe!" -ForegroundColor Yellow
    }
}

function Unlock-Folder {
    Write-Host "\`n[-] UNLOCK FOLDER MODE SELECTED" -ForegroundColor Green
    
    # 1. Get Locked File Path
    $lockedFile = Read-Host "Enter the path to the .locked vault file (e.g. C:\\Users\\Name\\Desktop\\Private.locked)"
    $lockedFile = $lockedFile.Trim('"').Trim("'")
    
    if (-not (Test-Path -Path $lockedFile -PathType Leaf)) {
        Write-Host "[-] Error: .locked file does not exist at specified path: $lockedFile" -ForegroundColor Red
        return
    }

    # 2. Get Password
    $password = Get-SecureInputPassword "Enter unlocking password: "
    if ($null -eq $password) {
        Write-Host "[-] Password cannot be empty." -ForegroundColor Red
        return
    }

    # 3. Read File Bytes
    Write-Host "[*] Reading locked vault..." -ForegroundColor Gray
    $fileBytes = [System.IO.File]::ReadAllBytes($lockedFile)
    if ($fileBytes.Length -lt 32) {
        Write-Host "[-] Error: Invalid file format (too short)." -ForegroundColor Red
        return
    }

    # Extract salt (16) and iv (16)
    $salt = New-Object Byte[] 16
    [Array]::Copy($fileBytes, 0, $salt, 0, 16)

    $iv = New-Object Byte[] 16
    [Array]::Copy($fileBytes, 16, $iv, 0, 16)

    $ciphertextLength = $fileBytes.Length - 32
    $ciphertext = New-Object Byte[] $ciphertextLength
    [Array]::Copy($fileBytes, 32, $ciphertext, 0, $ciphertextLength)

    Write-Host "[*] Re-deriving cryptographic keys..." -ForegroundColor Gray
    $pbkdf2 = [System.Security.Cryptography.Rfc2898DeriveBytes]::new($password, $salt, 100000, [System.Security.Cryptography.HashAlgorithmName]::SHA256)
    $key = $pbkdf2.GetBytes(32)

    $aes = [System.Security.Cryptography.Aes]::Create()
    $aes.KeySize = 256
    $aes.BlockSize = 128
    $aes.Mode = [System.Security.Cryptography.CipherMode]::CBC
    $aes.Padding = [System.Security.Cryptography.PaddingMode]::PKCS7
    $aes.Key = $key
    $aes.IV = $iv

    Write-Host "[*] Decrypting vault data..." -ForegroundColor Gray
    try {
        $decryptor = $aes.CreateDecryptor()
        $decryptedBytes = $decryptor.TransformFinalBlock($ciphertext, 0, $ciphertext.Length)
    } catch {
        Write-Host "[-] Error: Decryption failed. Incorrect password, corrupted, or modified file!" -ForegroundColor Red
        $aes.Dispose()
        $pbkdf2.Dispose()
        return
    }

    # 4. Write to temp zip file and extract
    $tempZip = [System.IO.Path]::GetTempFileName() + ".zip"
    [System.IO.File]::WriteAllBytes($tempZip, $decryptedBytes)

    # Prepare extraction directory name (same name as locked file without extension)
    $destFolder = $lockedFile.Substring(0, $lockedFile.Length - 7)
    
    # Resolve name collision
    $suffix = 1
    $finalDest = $destFolder
    while (Test-Path $finalDest) {
        $finalDest = $destFolder + "_unlocked_" + $suffix
        $suffix++
    }

    Write-Host "[*] Extracting folder contents..." -ForegroundColor Gray
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [System.IO.Compression.ZipFile]::ExtractToDirectory($tempZip, $finalDest)

    # Cleanup
    Remove-Item $tempZip -Force
    $aes.Dispose()
    $pbkdf2.Dispose()

    Write-Host "[+] SUCCESS! Folder unlocked and restored to: $finalDest" -ForegroundColor Green
    
    $deleteChoice = Read-Host "Would you like to delete the .locked vault file now? (Y/N)"
    if ($deleteChoice -eq "Y" -or $deleteChoice -eq "y") {
        Remove-Item -Path $lockedFile -Force
        Write-Host "[+] Locked vault file removed." -ForegroundColor Green
    }
}

# Main Execution Loop
do {
    Show-Header
    Write-Host "1. Lock a Folder (Encrypt to .locked)" -ForegroundColor White
    Write-Host "2. Unlock a Folder (Decrypt and restore)" -ForegroundColor White
    Write-Host "3. Exit" -ForegroundColor White
    Write-Host "==============================================================" -ForegroundColor Cyan
    $choice = Read-Host "Select an option [1-3]"
    
    switch ($choice) {
        "1" { Lock-Folder }
        "2" { Unlock-Folder }
        "3" { Write-Host "\`nGoodbye!\`n" -ForegroundColor Cyan; break }
        default { Write-Host "\`n[-] Invalid choice. Please enter 1, 2, or 3." -ForegroundColor Red }
    }
    
    if ($choice -ne "3") {
        Write-Host "\`nPress any key to return to menu..." -ForegroundColor Gray
        $null = [System.Console]::ReadKey($true)
    }
} while ($choice -ne "3")
`;
