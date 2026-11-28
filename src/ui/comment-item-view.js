import { formatShortDateId } from "../core/comments.js";
import { applyAvatar, cloneTemplateElement, qs, qsForm, qsTextarea } from "./dom.js";

/**
 * @typedef {import("../core/validate.js").CommentItem} CommentItem
 * @typedef {import("../core/validate.js").AuthUser} AuthUser
 */

/** @type {Record<"bug" | "suggestion" | "praise", string>} */
const CATEGORY_BADGES = {
  bug: "🐛 Bug",
  suggestion: "💡 Saran",
  praise: "⭐ Apresiasi",
};

/**
 * Membangun satu baris balasan dari template reply.
 * @param {CommentItem} reply
 * @param {ReadonlySet<string>} creatorUids
 * @param {HTMLTemplateElement} replyTpl
 * @returns {HTMLElement}
 */
function buildReplyNode(reply, creatorUids, replyTpl) {
  const replyEl = cloneTemplateElement(replyTpl);
  applyAvatar(replyEl, reply.authorPhotoUrl, reply.authorName);

  qs(replyEl, '[data-ref="author"]').textContent = reply.authorName;
  qs(replyEl, '[data-ref="creator-badge"]').hidden = !creatorUids.has(reply.authorUid);
  qs(replyEl, '[data-ref="date"]').textContent = formatShortDateId(reply.createdAtMs);
  qs(replyEl, '[data-ref="text"]').textContent = reply.text;
  return replyEl;
}

/**
 * Mengatur visibilitas tombol balas & tandai selesai beserta aria-label unik.
 * @param {HTMLElement} itemEl
 * @param {CommentItem} comment
 * @param {AuthUser | null} user
 * @param {ReadonlySet<string>} creatorUids
 */
function applyCommentActions(itemEl, comment, user, creatorUids) {
  const actionsEl = qs(itemEl, '[data-ref="actions"]');
  actionsEl.hidden = !user;
  if (!user) return;

  const replyBtn = qs(itemEl, '[data-ref="reply-toggle-btn"]');
  replyBtn.dataset.commentId = comment.id;
  replyBtn.setAttribute("aria-label", `Balas komentar ${comment.authorName}`);

  const isActionable = comment.category === "bug" || comment.category === "suggestion";
  const canResolve = isActionable && (creatorUids.has(user.uid) || user.uid === comment.authorUid);
  const resolveBtn = qs(itemEl, '[data-ref="resolve-btn"]');
  resolveBtn.hidden = !canResolve;

  if (canResolve) {
    resolveBtn.dataset.commentId = comment.id;
    const nextLabel = comment.resolved ? "Buka Kembali" : "Tandai Diperbaiki";
    resolveBtn.textContent = comment.resolved ? "Buka Kembali" : "✅ Tandai Diperbaiki";
    resolveBtn.setAttribute("aria-label", `${nextLabel} laporan ${comment.authorName}`);
  }
}

/**
 * Membangun node komentar induk beserta form balasan dan daftar balasan bertingkat.
 * @param {{
 *   comment: CommentItem,
 *   replies: readonly CommentItem[],
 *   creatorUids: ReadonlySet<string>,
 *   user: AuthUser | null,
 *   activeReplyParentId: string | null,
 *   commentTpl: HTMLTemplateElement,
 *   replyTpl: HTMLTemplateElement
 * }} params
 * @returns {HTMLElement}
 */
export function buildCommentNode({
  comment,
  replies,
  creatorUids,
  user,
  activeReplyParentId,
  commentTpl,
  replyTpl,
}) {
  const itemEl = cloneTemplateElement(commentTpl);
  itemEl.dataset.resolved = String(comment.resolved);
  applyAvatar(itemEl, comment.authorPhotoUrl, comment.authorName);

  qs(itemEl, '[data-ref="author"]').textContent = comment.authorName;
  qs(itemEl, '[data-ref="creator-badge"]').hidden = !creatorUids.has(comment.authorUid);

  const badgeEl = qs(itemEl, '[data-ref="category-badge"]');
  if (comment.category === "reply") {
    badgeEl.hidden = true;
  } else {
    badgeEl.hidden = false;
    badgeEl.dataset.category = comment.category;
    badgeEl.textContent = CATEGORY_BADGES[comment.category];
  }

  const resolvedEl = qs(itemEl, '[data-ref="resolved-badge"]');
  resolvedEl.hidden = !comment.resolved;
  if (comment.resolved) {
    const resolverText = comment.resolvedByName ? ` · ${comment.resolvedByName}` : "";
    resolvedEl.textContent = `✅ Sudah Diperbaiki${resolverText}`;
  }

  qs(itemEl, '[data-ref="date"]').textContent = formatShortDateId(comment.createdAtMs);
  qs(itemEl, '[data-ref="text"]').textContent = comment.text;

  applyCommentActions(itemEl, comment, user, creatorUids);

  const replyForm = qsForm(itemEl, '[data-ref="reply-form"]');
  const showReplyForm = Boolean(user) && activeReplyParentId === comment.id;
  replyForm.hidden = !showReplyForm;
  replyForm.dataset.parentId = comment.id;
  if (showReplyForm) {
    qsTextarea(replyForm, '[data-ref="reply-input"]').placeholder =
      `Balas ${comment.authorName}...`;
  }

  const replyListEl = qs(itemEl, '[data-ref="reply-list"]');
  replyListEl.hidden = replies.length === 0;
  if (replies.length > 0) {
    replyListEl.replaceChildren(...replies.map((r) => buildReplyNode(r, creatorUids, replyTpl)));
  }

  return itemEl;
}
