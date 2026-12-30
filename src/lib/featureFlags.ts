import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

const CREDITS_ENABLED_KEY = 'rastreapisos_credits_enabled_v1';

export const DEFAULT_CREDITS_ENABLED = false;

export function parseCreditsEnabledValue(raw: unknown): boolean | null {
  if (typeof raw === 'boolean') return raw;
  if (raw === 'true' || raw === '1') return true;
  if (raw === 'false' || raw === '0') return false;
  return null;
}

export function loadCreditsEnabledLocal(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return DEFAULT_CREDITS_ENABLED;
    }
    const parsed = parseCreditsEnabledValue(
      window.localStorage.getItem(CREDITS_ENABLED_KEY)
    );
    return parsed === null ? DEFAULT_CREDITS_ENABLED : parsed;
  } catch {
    return DEFAULT_CREDITS_ENABLED;
  }
}

export function saveCreditsEnabledLocal(enabled: boolean): boolean {
  const clean = Boolean(enabled);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(CREDITS_ENABLED_KEY, clean ? '1' : '0');
    }
  } catch {
    // ignore storage errors
  }
  return clean;
}

export async function fetchCreditsEnabledFromFirestore(): Promise<boolean | null> {
  try {
    const snap = await getDoc(doc(db, 'appSettings', 'features'));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return parseCreditsEnabledValue(data.creditsEnabled);
  } catch {
    return null;
  }
}

export async function saveCreditsEnabledToFirestore(
  enabled: boolean
): Promise<void> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified) return;
  try {
    await setDoc(doc(db, 'appSettings', 'features'), {
      id: 'features',
      creditsEnabled: Boolean(enabled),
      updatedByUid: current.uid,
      updatedAtServer: serverTimestamp(),
    });
  } catch (err) {
    console.warn('[featureFlags] Firestore save skipped:', err);
  }
}
