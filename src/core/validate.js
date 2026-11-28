/**
 * @typedef {import("./types.js").WorkCategory} WorkCategory
 * @typedef {import("./types.js").WorkEntry} WorkEntry
 * @typedef {import("./types.js").CommentCategory} CommentCategory
 * @typedef {import("./types.js").CommentItem} CommentItem
 * @typedef {import("./types.js").WatcherItem} WatcherItem
 * @typedef {import("./types.js").NotificationType} NotificationType
 * @typedef {import("./types.js").NotificationItem} NotificationItem
 * @typedef {import("./types.js").AuthUser} AuthUser
 */

/** @param {unknown} value @returns {value is Record<string, unknown>} */
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** @param {unknown} raw @param {number} maxLen @returns {string} */
export function sanitizeText(raw, maxLen) {
  if (typeof raw !== "string") return "";
  return raw.trim().slice(0, maxLen);
}

/** @param {unknown} raw @param {number} [maxLen] @returns {string | null} */
export function sanitizeHttpUrl(raw, maxLen = 500) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > maxLen) return null;
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return null;
}

/** @param {unknown} raw @returns {number | null} */
export function extractTimestampMs(raw) {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (!isRecord(raw)) return null;
  const toMillisFn = raw.toMillis;
  if (typeof toMillisFn === "function") return Number(toMillisFn.call(raw));
  if (typeof raw.seconds === "number") {
    const nanos = typeof raw.nanoseconds === "number" ? raw.nanoseconds : 0;
    return raw.seconds * 1000 + Math.floor(nanos / 1_000_000);
  }
  return null;
}

/** @param {unknown} raw @returns {WorkCategory} */
function normalizeWorkCategory(raw) {
  if (raw === "game" || raw === "tool" || raw === "other") return raw;
  return "other";
}

/** @param {unknown} raw @returns {CommentCategory} */
function normalizeCommentCategory(raw) {
  if (raw === "bug" || raw === "suggestion" || raw === "praise" || raw === "reply") return raw;
  return "praise";
}

/** @param {unknown} raw @returns {NotificationType} */
function normalizeNotificationType(raw) {
  if (raw === "comment" || raw === "reply" || raw === "resolved") return raw;
  return "comment";
}

/** @param {unknown} raw @returns {WorkEntry | null} */
export function sanitizeWorkEntry(raw) {
  if (!isRecord(raw)) return null;
  const slug = sanitizeText(raw.slug, 100);
  const title = sanitizeText(raw.title, 120);
  if (!slug || !title || !/^[a-z0-9-]+$/.test(slug)) return null;

  const hostingMode = raw.hostingMode === "external" ? "external" : "embedded";
  const externalUrl = hostingMode === "external" ? sanitizeHttpUrl(raw.externalUrl, 500) : null;
  if (hostingMode === "external" && !externalUrl) return null;

  const authors = Array.isArray(raw.authorNames)
    ? raw.authorNames.map((n) => sanitizeText(n, 80)).filter(Boolean)
    : [];

  return {
    slug,
    title,
    description: sanitizeText(raw.description, 400),
    authorNames: authors.length > 0 ? authors : ["Anggota AI Coder"],
    category: normalizeWorkCategory(raw.category),
    thumbnailFile: sanitizeText(raw.thumbnailFile, 120) || "thumbnail.svg",
    hostingMode,
    externalUrl,
  };
}

/** @param {unknown} rawList @returns {WorkEntry[]} */
export function sanitizeWorksRegistry(rawList) {
  if (!Array.isArray(rawList)) return [];
  /** @type {WorkEntry[]} */
  const clean = [];
  for (const item of rawList) {
    const parsed = sanitizeWorkEntry(item);
    if (parsed) clean.push(parsed);
  }
  return clean;
}

/** @param {string} id @param {unknown} raw @returns {CommentItem | null} */
export function sanitizeComment(id, raw) {
  if (!isRecord(raw)) return null;
  const text = sanitizeText(raw.text, 1000);
  const authorUid = sanitizeText(raw.authorUid, 128);
  if (!text || !authorUid) return null;

  const parentRaw = sanitizeText(raw.parentId, 128);
  const resolvedByRaw = sanitizeText(raw.resolvedByName, 80);
  return {
    id,
    authorUid,
    authorName: sanitizeText(raw.authorName, 80) || "Anonim",
    authorPhotoUrl: sanitizeHttpUrl(raw.authorPhotoUrl, 500),
    text,
    category: normalizeCommentCategory(raw.category),
    parentId: parentRaw || null,
    resolved: Boolean(raw.resolved),
    resolvedByName: resolvedByRaw || null,
    resolvedAtMs: extractTimestampMs(raw.resolvedAt),
    createdAtMs: extractTimestampMs(raw.createdAt),
  };
}

/** @param {string} id @param {unknown} raw @param {string} fallbackSlug @returns {WatcherItem | null} */
export function sanitizeWatcher(id, raw, fallbackSlug) {
  if (!isRecord(raw)) return null;
  const uid = sanitizeText(raw.uid, 128) || id;
  if (!uid) return null;
  return {
    uid,
    role: raw.role === "creator" ? "creator" : "follower",
    displayName: sanitizeText(raw.displayName, 80) || "Pengguna",
    workSlug: sanitizeText(raw.workSlug, 100) || fallbackSlug,
    createdAtMs: extractTimestampMs(raw.createdAt),
  };
}

/** @param {string} id @param {unknown} raw @param {string} recipientUid @returns {NotificationItem | null} */
export function sanitizeNotification(id, raw, recipientUid) {
  if (!isRecord(raw)) return null;
  const workSlug = sanitizeText(raw.workSlug, 100);
  if (!workSlug) return null;
  return {
    id,
    recipientUid: sanitizeText(raw.recipientUid, 128) || recipientUid,
    senderUid: sanitizeText(raw.senderUid, 128),
    senderName: sanitizeText(raw.senderName, 80) || "Seseorang",
    senderPhotoUrl: sanitizeHttpUrl(raw.senderPhotoUrl, 500),
    workSlug,
    workTitle: sanitizeText(raw.workTitle, 120) || workSlug,
    commentId: sanitizeText(raw.commentId, 128),
    type: normalizeNotificationType(raw.type),
    category: normalizeCommentCategory(raw.category),
    previewText: sanitizeText(raw.previewText, 200),
    read: Boolean(raw.read),
    createdAtMs: extractTimestampMs(raw.createdAt),
  };
}
