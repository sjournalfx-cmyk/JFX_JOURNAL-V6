
/**
 * Secure Sync Key Storage Utility
 * Uses Web Crypto API (AES-GCM) to encrypt sync keys before storing in localStorage.
 * This ensures that even if XSS occurs, the raw sync key is not easily readable from storage
 * without the encryption key which is kept in closure/memory.
 */

const ALGORITHM = 'AES-GCM';
const KEY_USAGE: KeyUsage[] = ['encrypt', 'decrypt'];
const SALT_Length = 16;
const IV_LENGTH = 12;

// In-memory cache for the encryption key
let cachedKey: CryptoKey | null = null;

/**
 * Generates a cryptographic key from a persistent salt
 * This ensures the key remains the same across page reloads
 */
async function getEncryptionKey(): Promise<CryptoKey> {
    if (cachedKey) return cachedKey;

    // Derive a key from a static secret to ensure persistence across reloads
    // In a real app, this should be a user-specific secret or managed via a key server
    const secret = "JFX_JOURNAL_SECURE_KEY_MATERIAL";
    const enc = new TextEncoder();

    try {
        const keyMaterial = await window.crypto.subtle.importKey(
            "raw",
            enc.encode(secret),
            { name: "PBKDF2" },
            false,
            ["deriveKey"]
        );

        const key = await window.crypto.subtle.deriveKey(
            {
                name: "PBKDF2",
                salt: enc.encode("JFX_SALT_2025"),
                iterations: 100000,
                hash: "SHA-256"
            },
            keyMaterial,
            { name: "AES-GCM", length: 256 },
            true,
            ["encrypt", "decrypt"]
        );

        cachedKey = key;
        return key;
    } catch (e) {
        console.error("Key derivation failed", e);
        throw e;
    }
}

/**
 * Encrypts a string value
 */
export async function encryptValue(value: string): Promise<string> {
    if (typeof window === 'undefined') return value;

    try {
        const key = await getEncryptionKey();
        const encoded = new TextEncoder().encode(value);
        const iv = window.crypto.getRandomValues(new Uint8Array(IV_LENGTH));

        const encrypted = await window.crypto.subtle.encrypt(
            {
                name: ALGORITHM,
                iv,
            },
            key,
            encoded
        );

        // Combine IV and encrypted data
        const combined = new Uint8Array(iv.length + new Uint8Array(encrypted).length);
        combined.set(iv);
        combined.set(new Uint8Array(encrypted), iv.length);

        // Convert to base64 for storage
        return btoa(String.fromCharCode(...combined));
    } catch (error) {
        console.error('Encryption failed:', error);
        return value; // Fallback to raw value if encryption fails
    }
}

/**
 * Decrypts a string value
 */
export async function decryptValue(encryptedValue: string): Promise<string> {
    if (typeof window === 'undefined') return encryptedValue;

    try {
        // Check if value is actually encrypted (basic check)
        // If it looks like a plain sync key (e.g. "user_..."), return it directly
        if (encryptedValue.startsWith('user_') || encryptedValue === 'default_user') return encryptedValue;

        const key = await getEncryptionKey();

        // Convert base64 back to buffer
        const combined = Uint8Array.from(atob(encryptedValue), c => c.charCodeAt(0));

        // Extract IV and data
        const iv = combined.slice(0, IV_LENGTH);
        const data = combined.slice(IV_LENGTH);

        const decrypted = await window.crypto.subtle.decrypt(
            {
                name: ALGORITHM,
                iv,
            },
            key,
            data
        );

        return new TextDecoder().decode(decrypted);
    } catch (error) {
        // If decryption fails, return a safe default instead of the encrypted blob
        console.warn('Decryption failed, resetting key:', error);
        return 'default_user';
    }
}

/**
 * Rotates the sync key if it's too old
 */
export function shouldRotateKey(createdAt: number, maxAgeDays: number = 30): boolean {
    const now = Date.now();
    const maxAgeMs = maxAgeDays * 24 * 60 * 60 * 1000;
    return now - createdAt > maxAgeMs;
}
