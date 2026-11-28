import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import { sanitizeHttpUrl, sanitizeText } from "../core/validate.js";
import { auth, googleProvider } from "./firebase-config.js";

/** @typedef {import("../core/types.js").AuthUser} AuthUser */

/**
 * Melanggan perubahan status login Firebase Auth dan melepasnya saat signal di-abort.
 * @param {(user: AuthUser | null) => void} onUser
 * @param {AbortSignal} signal
 */
export function subscribeAuth(onUser, signal) {
  const stop = onAuthStateChanged(auth, (rawUser) => {
    if (!rawUser) {
      onUser(null);
      return;
    }
    onUser({
      uid: rawUser.uid,
      displayName: sanitizeText(rawUser.displayName, 80) || "Pengguna",
      photoUrl: sanitizeHttpUrl(rawUser.photoURL, 500),
    });
  });

  signal.addEventListener("abort", () => stop(), { once: true });
}

/**
 * Memulai login akun Google lewat popup dengan fallback redirect untuk webview.
 * @returns {Promise<void>}
 */
export async function signInWithGoogle() {
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? /** @type {{ code?: string }} */ (error).code
        : undefined;
    if (code === "auth/popup-blocked") {
      await signInWithRedirect(auth, googleProvider);
      return;
    }
    throw error;
  }
}

/**
 * Mengakhiri sesi pengguna saat ini.
 * @returns {Promise<void>}
 */
export async function signOutUser() {
  await signOut(auth);
}
