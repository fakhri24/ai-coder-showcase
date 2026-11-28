import { signInWithGoogle } from "../services/auth-service.js";
import { setWorkCommentResolved } from "../services/comments-service.js";
import { fanOutNotifications } from "../services/notifications-service.js";
import { removeWatcher, setWatcherRole } from "../services/watchers-service.js";
import { toggleWorkStar } from "../services/works-service.js";

/**
 * @typedef {import("../core/app-state.js").AppState} AppState
 * @typedef {import("../core/types.js").WatcherRole} WatcherRole
 * @typedef {{ getState: () => AppState, setState: (updater: (prev: AppState) => AppState) => void }} StoreApi
 */

/** @param {StoreApi} store @param {WatcherRole} targetRole */
export async function handleToggleWatcher(store, targetRole) {
  const state = store.getState();
  if (state.route.view !== "detail") return;
  if (!state.user) {
    await signInWithGoogle();
    return;
  }

  const workId = state.route.slug;
  const existing = state.watchers.find((w) => w.uid === state.user?.uid);
  store.setState((prev) => ({ ...prev, watchersUpdating: true }));

  try {
    if (existing?.role === targetRole) {
      await removeWatcher(workId, state.user.uid);
    } else {
      await setWatcherRole(workId, state.user, targetRole, Boolean(existing));
    }
  } finally {
    store.setState((prev) => ({ ...prev, watchersUpdating: false }));
  }
}

/** @param {StoreApi} store */
export async function handleToggleStar(store) {
  const state = store.getState();
  if (state.route.view !== "detail") return;
  if (!state.user) {
    await signInWithGoogle();
    return;
  }

  const slug = state.route.slug;
  const prevStarred = state.isStarred;
  const delta = prevStarred ? -1 : 1;

  store.setState((prev) => ({
    ...prev,
    isStarred: !prevStarred,
    starCounts: {
      ...prev.starCounts,
      [slug]: Math.max(0, (prev.starCounts[slug] ?? 0) + delta),
    },
  }));

  try {
    await toggleWorkStar(slug, state.user.uid, prevStarred);
  } catch (error) {
    store.setState((prev) => ({
      ...prev,
      isStarred: prevStarred,
      starCounts: {
        ...prev.starCounts,
        [slug]: Math.max(0, (prev.starCounts[slug] ?? 0) - delta),
      },
    }));
    throw error;
  }
}

/** @param {StoreApi} store @param {string} commentId */
export async function handleToggleResolve(store, commentId) {
  const state = store.getState();
  if (state.route.view !== "detail" || !state.user) return;
  const work = state.works.find((w) => w.slug === state.route.slug);
  const target = state.comments.find((c) => c.id === commentId);
  if (!target) return;

  const nextResolved = !target.resolved;
  await setWorkCommentResolved(state.route.slug, commentId, nextResolved, state.user.displayName);
  if (!nextResolved || target.authorUid === state.user.uid) return;

  try {
    await fanOutNotifications([], [target.authorUid], {
      senderUid: state.user.uid,
      senderName: state.user.displayName,
      senderPhotoUrl: state.user.photoUrl,
      workSlug: state.route.slug,
      workTitle: work?.title ?? state.route.slug,
      commentId: target.id,
      type: "resolved",
      category: target.category,
      previewText: target.text,
    });
  } catch {
    // Abaikan kegagalan fan-out notifikasi sekunder.
  }
}
