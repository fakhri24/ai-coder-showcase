/**
 * @typedef {import("./types.js").CommentItem} CommentItem
 * @typedef {import("./types.js").TopLevelCommentCategory} TopLevelCommentCategory
 * @typedef {"all" | TopLevelCommentCategory} CommentFilter
 * @typedef {{ all: number, bug: number, suggestion: number, praise: number }} CommentCounts
 * @typedef {{ total: number, resolved: number }} IssueStats
 */

/**
 * Mengurutkan balasan berdasarkan waktu dibuat dari terlama ke terbaru.
 * @param {CommentItem} item
 * @returns {number}
 */
function getAscSortValue(item) {
  if (item.createdAtMs === null) return Number.MAX_SAFE_INTEGER;
  return item.createdAtMs;
}

/**
 * Mencatat komentar induk dan memperbarui statistik kategori serta penyelesaian.
 * @param {CommentItem} item
 * @param {CommentItem[]} topLevel
 * @param {CommentCounts} counts
 * @param {IssueStats} issueStats
 */
function recordRootComment(item, topLevel, counts, issueStats) {
  topLevel.push(item);
  counts.all += 1;
  if (item.category === "bug" || item.category === "suggestion" || item.category === "praise") {
    counts[item.category] += 1;
  }
  if (item.category === "bug" || item.category === "suggestion") {
    issueStats.total += 1;
    if (item.resolved) issueStats.resolved += 1;
  }
}

/**
 * Mengelompokkan komentar induk dan balasan serta menghitung statistik per kategori.
 * @param {readonly CommentItem[]} comments
 * @returns {{
 *   topLevel: CommentItem[],
 *   repliesByParent: Record<string, CommentItem[]>,
 *   counts: CommentCounts,
 *   issueStats: IssueStats
 * }}
 */
export function groupAndCountComments(comments) {
  /** @type {CommentItem[]} */
  const topLevel = [];
  /** @type {Record<string, CommentItem[]>} */
  const repliesByParent = {};
  const counts = { all: 0, bug: 0, suggestion: 0, praise: 0 };
  const issueStats = { total: 0, resolved: 0 };

  for (const rawItem of comments) {
    const item = structuredClone(rawItem);
    if (item.parentId) {
      if (!repliesByParent[item.parentId]) repliesByParent[item.parentId] = [];
      repliesByParent[item.parentId].push(item);
    } else {
      recordRootComment(item, topLevel, counts, issueStats);
    }
  }

  for (const parentId of Object.keys(repliesByParent)) {
    repliesByParent[parentId].sort((a, b) => getAscSortValue(a) - getAscSortValue(b));
  }

  return { topLevel, repliesByParent, counts, issueStats };
}

/**
 * Menyaring komentar induk sesuai chip filter aktif.
 * @param {readonly CommentItem[]} topLevel
 * @param {CommentFilter} filter
 * @returns {CommentItem[]}
 */
export function filterTopLevelComments(topLevel, filter) {
  if (filter === "all") return structuredClone([...topLevel]);
  return structuredClone(topLevel.filter((item) => item.category === filter));
}

/**
 * Mengumpulkan UID penerima notifikasi unik tanpa menyertakan pengirim sendiri.
 * @param {readonly string[]} watcherUids
 * @param {readonly string[]} extraUids
 * @param {string} senderUid
 * @returns {string[]}
 */
export function collectNotificationRecipients(watcherUids, extraUids, senderUid) {
  /** @type {Set<string>} */
  const unique = new Set();
  for (const uid of [...watcherUids, ...extraUids]) {
    const clean = uid.trim();
    if (clean && clean !== senderUid) {
      unique.add(clean);
    }
  }
  return [...unique];
}

/**
 * Memotong pratinjau teks notifikasi menjadi satu baris rapi dalam batas panjang tertentu.
 * @param {string} text
 * @param {number} [maxLen]
 * @returns {string}
 */
export function truncatePreview(text, maxLen = 180) {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return "-";
  if (normalized.length <= maxLen) return normalized;
  if (maxLen <= 3) return normalized.slice(0, maxLen);
  return `${normalized.slice(0, maxLen - 3)}...`;
}

/**
 * Memformat milidetik epoch ke tanggal singkat lokal Indonesia.
 * @param {number | null | undefined} timestampMs
 * @returns {string}
 */
export function formatShortDateId(timestampMs) {
  if (typeof timestampMs !== "number" || !Number.isFinite(timestampMs)) {
    return "Baru saja";
  }
  return new Date(timestampMs).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
