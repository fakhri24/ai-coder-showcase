import { postWorkComment } from "../services/comments-service.js";
import { fanOutNotifications } from "../services/notifications-service.js";
import { qsTextarea } from "./dom.js";

/**
 * @typedef {import("../core/app-state.js").AppState} AppState
 * @typedef {{ getState: () => AppState, setState: (updater: (prev: AppState) => AppState) => void }} StoreApi
 */

/**
 * @param {StoreApi} store
 * @param {AppState} state
 * @param {string} workSlug
 * @param {string} workTitle
 * @param {readonly string[]} watcherUids
 */
async function submitTopLevelComment(store, state, workSlug, workTitle, watcherUids) {
  const user = state.user;
  const text = state.commentText.trim();
  if (!user || !text) return;

  store.setState((prev) => ({ ...prev, commentSubmitting: true }));
  try {
    const commentId = await postWorkComment(workSlug, user, text, {
      category: state.commentCategory,
      parentId: null,
    });
    store.setState((prev) => ({ ...prev, commentText: "", commentSubmitting: false }));
    void fanOutNotifications(watcherUids, [], {
      senderUid: user.uid,
      senderName: user.displayName,
      senderPhotoUrl: user.photoUrl,
      workSlug,
      workTitle,
      commentId,
      type: "comment",
      category: state.commentCategory,
      previewText: text,
    });
  } catch (error) {
    store.setState((prev) => ({ ...prev, commentSubmitting: false }));
    throw error;
  }
}

/**
 * @param {StoreApi} store
 * @param {HTMLFormElement} formEl
 * @param {AppState} state
 * @param {string} workSlug
 * @param {string} workTitle
 * @param {readonly string[]} watcherUids
 */
async function submitReplyComment(store, formEl, state, workSlug, workTitle, watcherUids) {
  const user = state.user;
  const parentId = formEl.dataset.parentId ?? "";
  const replyText = qsTextarea(formEl, '[data-ref="reply-input"]').value.trim();
  if (!user || !parentId || !replyText) return;

  const commentId = await postWorkComment(workSlug, user, replyText, {
    category: "reply",
    parentId,
  });
  const participantUids = state.comments
    .filter((c) => c.id === parentId || c.parentId === parentId)
    .map((c) => c.authorUid);

  store.setState((prev) => ({ ...prev, activeReplyParentId: null }));
  void fanOutNotifications(watcherUids, participantUids, {
    senderUid: user.uid,
    senderName: user.displayName,
    senderPhotoUrl: user.photoUrl,
    workSlug,
    workTitle,
    commentId,
    type: "reply",
    category: "reply",
    previewText: replyText,
  });
}

/**
 * Menangani pengiriman form komentar induk maupun balasan.
 * @param {StoreApi} store
 * @param {HTMLFormElement} formEl
 */
export async function handleSubmitFormAction(store, formEl) {
  const state = store.getState();
  if (state.route.view !== "detail" || !state.user) return;
  const workSlug = state.route.slug;
  const workTitle = state.works.find((w) => w.slug === workSlug)?.title ?? workSlug;
  const watcherUids = state.watchers.map((w) => w.uid);

  if (formEl.dataset.action === "submit-comment") {
    await submitTopLevelComment(store, state, workSlug, workTitle, watcherUids);
    return;
  }
  if (formEl.dataset.action === "submit-reply") {
    await submitReplyComment(store, formEl, state, workSlug, workTitle, watcherUids);
  }
}
