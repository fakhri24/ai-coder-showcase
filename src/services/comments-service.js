import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";
import { sanitizeComment, sanitizeHttpUrl, sanitizeText } from "../core/validate.js";
import { db } from "./firebase-config.js";

/**
 * @typedef {import("../core/types.js").CommentCategory} CommentCategory
 * @typedef {import("../core/types.js").CommentItem} CommentItem
 * @typedef {import("../core/types.js").AuthUser} AuthUser
 */

/**
 * Melanggan daftar komentar real-time untuk satu karya.
 * @param {string} workId
 * @param {(comments: CommentItem[]) => void} onComments
 * @param {(error: Error) => void} onError
 * @param {AbortSignal} signal
 */
export function subscribeWorkComments(workId, onComments, onError, signal) {
  const commentsQuery = query(
    collection(db, "works", workId, "comments"),
    orderBy("createdAt", "desc"),
  );

  const stop = onSnapshot(
    commentsQuery,
    (snapshot) => {
      /** @type {CommentItem[]} */
      const items = [];
      for (const docSnap of snapshot.docs) {
        const parsed = sanitizeComment(docSnap.id, docSnap.data());
        if (parsed) items.push(parsed);
      }
      onComments(items);
    },
    onError,
  );

  signal.addEventListener("abort", () => stop(), { once: true });
}

/**
 * Mengirim komentar baru atau balasan ke Firestore dan mengembalikan ID dokumennya.
 * @param {string} workId
 * @param {AuthUser} author
 * @param {string} text
 * @param {{ category: CommentCategory, parentId: string | null }} options
 * @returns {Promise<string>}
 */
export async function postWorkComment(workId, author, text, options) {
  const docRef = await addDoc(collection(db, "works", workId, "comments"), {
    authorUid: author.uid,
    authorName: sanitizeText(author.displayName, 80) || "Anonim",
    authorPhotoUrl: sanitizeHttpUrl(author.photoUrl, 500),
    text: sanitizeText(text, 1000),
    category: options.category,
    parentId: options.parentId,
    resolved: false,
    resolvedByName: null,
    resolvedAt: null,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

/**
 * Menandai komentar bug atau saran sebagai sudah diperbaiki atau dibuka kembali.
 * @param {string} workId
 * @param {string} commentId
 * @param {boolean} resolved
 * @param {string} resolverName
 * @returns {Promise<void>}
 */
export async function setWorkCommentResolved(workId, commentId, resolved, resolverName) {
  const cleanName = sanitizeText(resolverName, 80) || "Pembuat Karya";
  await updateDoc(doc(db, "works", workId, "comments", commentId), {
    resolved,
    resolvedByName: resolved ? cleanName : null,
    resolvedAt: resolved ? serverTimestamp() : null,
  });
}
