import { filterTopLevelComments, groupAndCountComments } from "../core/comments.js";
import { buildCommentNode } from "./comment-item-view.js";
import { qs, qsForm, qsTemplate, qsTextarea } from "./dom.js";

/**
 * @typedef {import("../core/app-state.js").AppState} AppState
 * @typedef {import("../core/comments.js").CommentCounts} CommentCounts
 * @typedef {import("../core/comments.js").CommentFilter} CommentFilter
 * @typedef {import("../core/types.js").TopLevelCommentCategory} TopLevelCommentCategory
 */

/** @type {Record<TopLevelCommentCategory, string>} */
const PLACEHOLDERS = {
  praise: "Tulis apresiasi atau kesanmu setelah mencoba karya ini...",
  suggestion: "Tulis ide atau saran fitur untuk versi berikutnya (v2.0)...",
  bug: "Jelaskan bug atau masalah yang kamu temukan (mis. tombol, skor, tampilan HP)...",
};

let lastCommentsListSignature = "";

/**
 * Memperbarui form komentar statis tanpa mengganti node textarea agar fokus tetap terjaga.
 * @param {HTMLElement} sectionEl
 * @param {AppState} state
 */
function renderCommentForm(sectionEl, state) {
  const signInPrompt = qs(sectionEl, '[data-ref="comment-signin"]');
  const formEl = qsForm(sectionEl, '[data-ui="comment-form"]');

  signInPrompt.hidden = Boolean(state.user);
  formEl.hidden = !state.user;
  if (!state.user) return;

  for (const btn of formEl.querySelectorAll('[data-action="pick-category"]')) {
    if (btn instanceof HTMLElement) {
      btn.setAttribute("aria-pressed", String(btn.dataset.category === state.commentCategory));
    }
  }

  const textareaEl = qsTextarea(formEl, '[data-ref="comment-input"]');
  textareaEl.placeholder = PLACEHOLDERS[state.commentCategory];
  if (textareaEl.value !== state.commentText) {
    textareaEl.value = state.commentText;
  }

  qs(formEl, '[data-ref="comment-count"]').textContent = `${state.commentText.length}/1000`;
  const submitBtn = qs(formEl, '[data-ref="comment-submit"]');
  const disabled = state.commentSubmitting || !state.commentText.trim();
  submitBtn.toggleAttribute("disabled", disabled);
  submitBtn.textContent = state.commentSubmitting ? "Mengirim..." : "Kirim";
}

/**
 * Memperbarui tombol filter kategori komentar beserta jumlah tiap kategori.
 * @param {HTMLElement} sectionEl
 * @param {CommentCounts} counts
 * @param {CommentFilter} activeFilter
 */
function renderFilterBar(sectionEl, counts, activeFilter) {
  const filterBar = qs(sectionEl, '[data-ref="comment-filters"]');
  filterBar.hidden = counts.all === 0;
  if (counts.all === 0) return;

  /** @type {Record<CommentFilter, string>} */
  const labels = {
    all: `Semua (${counts.all})`,
    bug: `🐛 Bug (${counts.bug})`,
    suggestion: `💡 Saran (${counts.suggestion})`,
    praise: `⭐ Apresiasi (${counts.praise})`,
  };

  for (const btn of filterBar.querySelectorAll('[data-action="filter-comments"]')) {
    if (!(btn instanceof HTMLElement)) continue;
    const key = /** @type {CommentFilter} */ (btn.dataset.filter ?? "all");
    btn.textContent = labels[key];
    btn.setAttribute("aria-pressed", String(key === activeFilter));
  }
}

/**
 * Merender seluruh bagian komentar beserta filter, balasan, dan status penyelesaian.
 * @param {AppState} state
 */
export function renderComments(state) {
  if (state.route.view !== "detail") {
    lastCommentsListSignature = "";
    return;
  }

  const sectionEl = qs(document, '[data-ref="comments-section"]');
  renderCommentForm(sectionEl, state);

  const { topLevel, repliesByParent, counts, issueStats } = groupAndCountComments(state.comments);

  const summaryEl = qs(sectionEl, '[data-ref="resolved-summary"]');
  summaryEl.hidden = issueStats.total === 0;
  summaryEl.textContent = `✅ ${issueStats.resolved}/${issueStats.total} dituntaskan`;

  renderFilterBar(sectionEl, counts, state.commentFilter);

  const watcherSig = state.watchers.map((w) => `${w.uid}:${w.role}`).join(",");
  const commentSig = state.comments.map((c) => `${c.id}:${c.resolved}:${c.text}`).join("|");
  const nextSignature = [
    state.route.slug,
    state.user?.uid ?? "",
    state.commentsLoading,
    state.commentFilter,
    state.activeReplyParentId ?? "",
    watcherSig,
    commentSig,
  ].join("::");

  if (nextSignature === lastCommentsListSignature) return;
  lastCommentsListSignature = nextSignature;

  const filtered = filterTopLevelComments(topLevel, state.commentFilter);
  const emptyEl = qs(sectionEl, '[data-ref="comment-empty"]');
  const listEl = qs(sectionEl, '[data-ref="comment-list"]');

  if (state.commentsLoading) {
    emptyEl.hidden = false;
    emptyEl.textContent = "Memuat komentar...";
    listEl.replaceChildren();
    return;
  }

  emptyEl.hidden = filtered.length > 0;
  if (filtered.length === 0) {
    emptyEl.textContent =
      state.commentFilter === "all"
        ? "Belum ada komentar. Jadilah yang pertama memberi masukan!"
        : "Belum ada komentar pada kategori ini.";
    listEl.replaceChildren();
    return;
  }

  const creatorUids = new Set(state.watchers.filter((w) => w.role === "creator").map((w) => w.uid));
  const commentTpl = qsTemplate(document, '[data-ref="tpl-comment-item"]');
  const replyTpl = qsTemplate(document, '[data-ref="tpl-reply-item"]');

  const nodes = filtered.map((comment) =>
    buildCommentNode({
      comment,
      replies: repliesByParent[comment.id] ?? [],
      creatorUids,
      user: state.user,
      activeReplyParentId: state.activeReplyParentId,
      commentTpl,
      replyTpl,
    }),
  );
  listEl.replaceChildren(...nodes);
}
