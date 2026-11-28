/**
 * Hashes a user password with a consistent app-scoped salt using SHA-256.
 */
export async function hashPassword(password: string): Promise<string> {
  const Crypto = await import('expo-crypto');
  const salted = `terraq_runner_v1::${password}`;
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, salted);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 24);
}
