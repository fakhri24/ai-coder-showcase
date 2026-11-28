import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";
import { collectNotificationRecipients, truncatePreview } from "../core/comments.js";
import { sanitizeHttpUrl, sanitizeNotification, sanitizeText } from "../core/validate.js";
import { db } from "./firebase-config.js";

/**
 * @typedef {import("../core/types.js").NotificationCategory} NotificationCategory
 * @typedef {import("../core/types.js").NotificationItem} NotificationItem
 * @typedef {import("../core/types.js").NotificationType} NotificationType
 */

/**
 * Memainkan nada ting halus via Web Audio API tanpa ketergantungan berkas audio eksternal.
 */
export function playNotificationTone() {
  try {
    const AudioCtx = window.AudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.09);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
    osc.onended = () => {
      void ctx.close();
    };
  } catch {
    // Abaikan pembatasan autoplay peramban.
  }
}

/**
 * Melanggan daftar 30 notifikasi terbaru milik pengguna aktif.
 * @param {string} uid
 * @param {(items: NotificationItem[]) => void} onNotifications
 * @param {(error: Error) => void} onError
 * @param {AbortSignal} signal
 */
export function subscribeUserNotifications(uid, onNotifications, onError, signal) {
  const notifQuery = query(
    collection(db, "users", uid, "notifications"),
    orderBy("createdAt", "desc"),
    limit(30),
  );

  const stop = onSnapshot(
    notifQuery,
    (snapshot) => {
      /** @type {NotificationItem[]} */
      const items = [];
      for (const docSnap of snapshot.docs) {
        const parsed = sanitizeNotification(docSnap.id, docSnap.data(), uid);
        if (parsed) items.push(parsed);
      }
      onNotifications(items);
    },
    onError,
  );

  signal.addEventListener("abort", () => stop(), { once: true });
}

/**
 * Mengirim notifikasi ke daftar penerima unik secara batch di Firestore.
 * @param {readonly string[]} watcherUids
 * @param {readonly string[]} extraUids
 * @param {{
 *   senderUid: string,
 *   senderName: string,
 *   senderPhotoUrl: string | null,
 *   workSlug: string,
 *   workTitle: string,
 *   commentId: string,
 *   type: NotificationType,
 *   category: NotificationCategory,
 *   previewText: string
 * }} payload
 * @returns {Promise<void>}
 */
export async function fanOutNotifications(watcherUids, extraUids, payload) {
  const recipients = collectNotificationRecipients(watcherUids, extraUids, payload.senderUid);
  if (recipients.length === 0) return;

  const safeSlug = sanitizeText(payload.workSlug, 100);
  const safeSender = sanitizeText(payload.senderName, 80) || "Anonim";
  const safePhoto = sanitizeHttpUrl(payload.senderPhotoUrl, 500);
  const safeTitle = sanitizeText(payload.workTitle, 120) || safeSlug;
  const safeCommentId = sanitizeText(payload.commentId, 128);
  const safePreview = truncatePreview(payload.previewText, 180);

  const batch = writeBatch(db);
  for (const recipientUid of recipients) {
    const notifRef = doc(collection(db, "users", recipientUid, "notifications"));
    batch.set(notifRef, {
      recipientUid,
      senderUid: payload.senderUid,
      senderName: safeSender,
      senderPhotoUrl: safePhoto,
      workSlug: safeSlug,
      workTitle: safeTitle,
      commentId: safeCommentId,
      type: payload.type,
      category: payload.category,
      previewText: safePreview,
      read: false,
      createdAt: serverTimestamp(),
    });
  }

  await batch.commit();
}

/**
 * Menandai satu notifikasi sebagai sudah dibaca.
 * @param {string} uid
 * @param {string} notifId
 * @returns {Promise<void>}
 */
export async function markNotificationRead(uid, notifId) {
  await updateDoc(doc(db, "users", uid, "notifications", notifId), { read: true });
}

/**
 * Menandai seluruh notifikasi belum terbaca sebagai sudah dibaca.
 * @param {string} uid
 * @param {readonly string[]} unreadIds
 * @returns {Promise<void>}
 */
export async function markAllNotificationsRead(uid, unreadIds) {
  if (unreadIds.length === 0) return;
  const batch = writeBatch(db);
  for (const notifId of unreadIds) {
    batch.update(doc(db, "users", uid, "notifications", notifId), { read: true });
  }
  await batch.commit();
}
