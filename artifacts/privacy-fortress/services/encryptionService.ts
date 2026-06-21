import * as ExpoCrypto from 'expo-crypto';

const PBKDF2_ITERATIONS = 100000;
const KEY_LENGTH = 256;
const SALT_SEPARATOR = ':';

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: KEY_LENGTH },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptMessage(plaintext: string, passphrase: string): Promise<string> {
  if (!passphrase) return plaintext;

  try {
    const enc = new TextEncoder();
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(passphrase, salt);

    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      enc.encode(plaintext)
    );

    const combined = [
      bufferToBase64(salt.buffer),
      bufferToBase64(iv.buffer),
      bufferToBase64(ciphertext),
    ].join(SALT_SEPARATOR);

    return `ENC:${combined}`;
  } catch {
    return plaintext;
  }
}

export async function decryptMessage(ciphertext: string, passphrase: string): Promise<string> {
  if (!passphrase || !ciphertext.startsWith('ENC:')) return ciphertext;

  try {
    const parts = ciphertext.slice(4).split(SALT_SEPARATOR);
    if (parts.length !== 3) return ciphertext;

    const salt = new Uint8Array(base64ToBuffer(parts[0]));
    const iv = new Uint8Array(base64ToBuffer(parts[1]));
    const encrypted = base64ToBuffer(parts[2]);

    const key = await deriveKey(passphrase, salt);
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      encrypted
    );

    return new TextDecoder().decode(decrypted);
  } catch {
    return '[Decryption failed — wrong passphrase?]';
  }
}

export async function generatePassphrase(): Promise<string> {
  const bytes = await ExpoCrypto.getRandomBytesAsync(12);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
    .match(/.{4}/g)!
    .join('-');
}
