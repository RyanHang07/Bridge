// Your API keys, encrypted in this browser. AES-256-GCM; the encryption key comes from your passphrase
// through PBKDF2 (SHA-256, 600,000 iterations). Only the ciphertext, salt and IV are stored. The passphrase
// never is, so a forgotten one means pasting the keys again.
// Honest limit: this protects keys at rest. While unlocked they are in this page's memory.

export type Keys = { anthropic?: string; google?: string };
export type Vault = { v: 1; salt: string; iv: string; data: string };

export const ITERATIONS = 600_000;
const STORE = "bridge:keys";
const bytes = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const toText = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const toBytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(passphrase: string, salt: Uint8Array<ArrayBuffer>) {
  // NFKC: the same passphrase typed on another keyboard still matches.
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase.normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function seal(keys: Keys, passphrase: string): Promise<Vault> {
  const salt = bytes(16);
  const iv = bytes(12);
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await derive(passphrase, salt), new TextEncoder().encode(JSON.stringify(keys)));
  return { v: 1, salt: toText(salt), iv: toText(iv), data: toText(new Uint8Array(data)) };
}

/** Null when the passphrase is wrong or the stored data was changed (GCM can't tell them apart). */
export async function open(vault: Vault, passphrase: string): Promise<Keys | null> {
  try {
    const key = await derive(passphrase, toBytes(vault.salt));
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: toBytes(vault.iv) }, key, toBytes(vault.data));
    return JSON.parse(new TextDecoder().decode(plain)) as Keys;
  } catch {
    return null;
  }
}

export function loadVault(): Vault | null {
  try {
    const v = JSON.parse(localStorage.getItem(STORE) ?? "null");
    return v?.v === 1 && v.salt && v.iv && v.data ? v : null;
  } catch {
    return null;
  }
}

/** False when the browser blocks storage: the keys then only last until the page closes. */
export function saveVault(vault: Vault): boolean {
  try {
    localStorage.setItem(STORE, JSON.stringify(vault));
    return true;
  } catch {
    return false;
  }
}

export function forgetVault() {
  try {
    localStorage.removeItem(STORE);
  } catch {
    // Storage is blocked, so there was nothing saved.
  }
}
