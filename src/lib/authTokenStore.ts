/**
 * In-memory token store for custom phone & admin Bearer sessions.
 * Tokens are intentionally kept in JS memory only (never localStorage/sessionStorage).
 */

let userBearerToken: string | null = null;
let adminBearerToken: string | null = null;

export function setUserBearerToken(token: string | null): void {
  userBearerToken = token;
}

export function getUserBearerToken(): string | null {
  return userBearerToken;
}

export function setAdminBearerToken(token: string | null): void {
  adminBearerToken = token;
}

export function getAdminBearerToken(): string | null {
  return adminBearerToken;
}

export function clearAllInMemoryTokens(): void {
  userBearerToken = null;
  adminBearerToken = null;
}

type FirebaseAuthBridge = {
  getUid: () => string | null;
  getIdToken: () => Promise<string | null>;
};

let firebaseBridge: FirebaseAuthBridge | null = null;

export function registerFirebaseAuthBridge(bridge: FirebaseAuthBridge | null): void {
  firebaseBridge = bridge;
}

export function getFirebaseUid(): string | null {
  return firebaseBridge?.getUid() ?? null;
}

export async function getFirebaseIdToken(): Promise<string | null> {
  if (!firebaseBridge) return null;
  try {
    return await firebaseBridge.getIdToken();
  } catch {
    return null;
  }
}
