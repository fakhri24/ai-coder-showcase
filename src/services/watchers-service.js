import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";
import { sanitizeText, sanitizeWatcher } from "../core/validate.js";
import { db } from "./firebase-config.js";

/**
 * @typedef {import("../core/types.js").WatcherItem} WatcherItem
 * @typedef {import("../core/types.js").WatcherRole} WatcherRole
 */

/**
 * Melanggan daftar pemantau (pembuat dan pengikut) pada satu karya.
 * @param {string} workId
 * @param {(watchers: WatcherItem[]) => void} onWatchers
 * @param {(error: Error) => void} onError
 * @param {AbortSignal} signal
 */
export function subscribeWorkWatchers(workId, onWatchers, onError, signal) {
  const stop = onSnapshot(
    collection(db, "works", workId, "watchers"),
    (snapshot) => {
      /** @type {WatcherItem[]} */
      const items = [];
      for (const docSnap of snapshot.docs) {
        const parsed = sanitizeWatcher(docSnap.id, docSnap.data(), workId);
        if (parsed) items.push(parsed);
      }
      onWatchers(items);
    },
    onError,
  );

  signal.addEventListener("abort", () => stop(), { once: true });
}

/**
 * Menyimpan atau memperbarui peran pemantau karya untuk pengguna aktif.
 * @param {string} workId
 * @param {{ uid: string, displayName: string }} user
 * @param {WatcherRole} role
 * @param {boolean} hasExisting
 * @returns {Promise<void>}
 */
export async function setWatcherRole(workId, user, role, hasExisting) {
  const watcherRef = doc(db, "works", workId, "watchers", user.uid);
  const safeName = sanitizeText(user.displayName, 80) || "Pengguna";

  if (hasExisting) {
    await updateDoc(watcherRef, {
      role,
      displayName: safeName,
    });
    return;
  }

  await setDoc(watcherRef, {
    uid: user.uid,
    role,
    displayName: safeName,
    workSlug: workId,
    createdAt: serverTimestamp(),
  });
}

/**
 * Menghapus status pemantau karya milik pengguna aktif.
 * @param {string} workId
 * @param {string} uid
 * @returns {Promise<void>}
 */
export async function removeWatcher(workId, uid) {
  await deleteDoc(doc(db, "works", workId, "watchers", uid));
}
