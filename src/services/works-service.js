import {
  collection,
  doc,
  increment,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";
import { db } from "./firebase-config.js";

/**
 * @typedef {import("https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js").Transaction} Transaction
 * @typedef {import("https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js").DocumentReference} DocumentReference
 * @typedef {import("https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js").DocumentSnapshot} DocumentSnapshot
 */

/**
 * Melanggan jumlah bintang seluruh karya dari koleksi Firestore works.
 * @param {(counts: Record<string, number>) => void} onCounts
 * @param {(error: Error) => void} onError
 * @param {AbortSignal} signal
 */
export function subscribeStarCounts(onCounts, onError, signal) {
  const stop = onSnapshot(
    collection(db, "works"),
    (snapshot) => {
      /** @type {Record<string, number>} */
      const next = {};
      for (const docSnap of snapshot.docs) {
        const rawCount = docSnap.data().starCount;
        next[docSnap.id] = typeof rawCount === "number" ? rawCount : 0;
      }
      onCounts(next);
    },
    onError,
  );

  signal.addEventListener("abort", () => stop(), { once: true });
}

/**
 * Melanggan status apakah pengguna saat ini sudah memberi bintang pada karya tertentu.
 * @param {string} workId
 * @param {string} uid
 * @param {(starred: boolean) => void} onStarred
 * @param {(error: Error) => void} onError
 * @param {AbortSignal} signal
 */
export function subscribeUserStar(workId, uid, onStarred, onError, signal) {
  const starRef = doc(db, "works", workId, "stars", uid);
  const stop = onSnapshot(
    starRef,
    (snap) => {
      onStarred(snap.exists());
    },
    onError,
  );

  signal.addEventListener("abort", () => stop(), { once: true });
}

/**
 * Menjalankan penghapusan bintang dalam transaksi Firestore.
 * @param {Transaction} tx
 * @param {DocumentReference} starRef
 * @param {DocumentReference} workRef
 * @param {DocumentSnapshot} starSnap
 * @param {DocumentSnapshot} workSnap
 */
function applyUnstarTx(tx, starRef, workRef, starSnap, workSnap) {
  if (!starSnap.exists()) return;
  tx.delete(starRef);
  if (workSnap.exists()) {
    tx.update(workRef, { starCount: increment(-1) });
  }
}

/**
 * Menjalankan penambahan bintang dalam transaksi Firestore serta membuat dokumen karya jika belum ada.
 * @param {Transaction} tx
 * @param {{ workId: string, uid: string, starRef: DocumentReference, workRef: DocumentReference }} refs
 * @param {DocumentSnapshot} starSnap
 * @param {DocumentSnapshot} workSnap
 */
function applyStarTx(tx, refs, starSnap, workSnap) {
  if (starSnap.exists()) return;
  tx.set(refs.starRef, { uid: refs.uid, workId: refs.workId, createdAt: serverTimestamp() });
  if (workSnap.exists()) {
    tx.update(refs.workRef, { starCount: increment(1) });
  } else {
    tx.set(refs.workRef, { slug: refs.workId, starCount: 1 });
  }
}

/**
 * Mengubah status bintang karya secara atomik dan membuat dokumen works/{slug} bila belum ada.
 * @param {string} workId
 * @param {string} uid
 * @param {boolean} currentlyStarred
 * @returns {Promise<void>}
 */
export async function toggleWorkStar(workId, uid, currentlyStarred) {
  const starRef = doc(db, "works", workId, "stars", uid);
  const workRef = doc(db, "works", workId);

  await runTransaction(db, async (tx) => {
    const [starSnap, workSnap] = await Promise.all([tx.get(starRef), tx.get(workRef)]);
    if (currentlyStarred) {
      applyUnstarTx(tx, starRef, workRef, starSnap, workSnap);
      return;
    }
    applyStarTx(tx, { workId, uid, starRef, workRef }, starSnap, workSnap);
  });
}
