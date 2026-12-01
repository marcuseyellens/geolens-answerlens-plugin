// BYOK 本地加密（EXB-03 / INV-X-10）：WebCrypto AES-GCM，密文 + IV；明文 key 永不写入 storage / 不进消息体 / 不外传
const enc = new TextEncoder();
const dec = new TextDecoder();

export interface KeyCipher { cipherText: string; iv: string; createdAt: number }

function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
function fromBase64(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function asBuffer(v: Uint8Array): ArrayBuffer {
  return v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength) as ArrayBuffer;
}

export async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', asBuffer(enc.encode(passphrase)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: asBuffer(salt), iterations: 100000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
}

// 仅内存中短暂持有明文 key；返回密文对象供落库
export async function encryptKey(plainKey: string, passphrase: string, createdAt = Date.now()): Promise<KeyCipher> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: asBuffer(iv) }, key, asBuffer(enc.encode(plainKey)));
  // salt 拼在 iv 前（iv = salt16+nonce12 的 base64），解密时拆开
  const packed = new Uint8Array(28);
  packed.set(salt, 0); packed.set(iv, 16);
  return { cipherText: toBase64(cipher), iv: toBase64(packed.buffer), createdAt };
}

export async function decryptKey(cipher: KeyCipher, passphrase: string): Promise<string> | never {
  const packed = fromBase64(cipher.iv);
  const salt = packed.slice(0, 16), iv = packed.slice(16, 28);
  const key = await deriveKey(passphrase, salt);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: asBuffer(iv) }, key, asBuffer(fromBase64(cipher.cipherText)));
  return dec.decode(plain);
}

export function hasPlainKeyInObject(obj: unknown): boolean {
  if (!obj || typeof obj !== 'object') return false;
  const keys = ['apiKey', 'secretKey', 'plainKey', 'key'];
  for (const k of Object.keys(obj as Record<string, unknown>)) {
    if (keys.includes(k) && typeof (obj as Record<string, unknown>)[k] === 'string') return true;
  }
  return false;
}
