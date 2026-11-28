import { signInWithGoogle, signOutUser } from "../services/auth-service.js";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notifications-service.js";
import { handleSubmitFormAction } from "./comment-actions.js";
import { dismissToast, showToast } from "./toast.js";
import { handleToggleResolve, handleToggleStar, handleToggleWatcher } from "./work-actions.js";

/**
 * @typedef {import("../core/app-state.js").AppState} AppState
 * @typedef {import("../core/types.js").TopLevelCommentCategory} TopLevelCommentCategory
 * @typedef {import("../core/comments.js").CommentFilter} CommentFilter
 * @typedef {{ getState: () => AppState, setState: (updater: (prev: AppState) => AppState) => void }} StoreApi
 */

/** @type {Record<string, (store: StoreApi, el: HTMLElement) => Promise<void> | void>} */
const CLICK_HANDLERS = {
  "toggle-theme": (store) => {
    store.setState((prev) => {
      const nextTheme = prev.theme === "dark" ? "light" : "dark";
      localStorage.setItem("showcase-theme", nextTheme);
      return { ...prev, theme: nextTheme };
    });
  },
  "sign-in": () => signInWithGoogle(),
  "sign-out": () => signOutUser(),
  "toggle-notif": (store) => {
    store.setState((prev) => ({ ...prev, notifPanelOpen: !prev.notifPanelOpen }));
  },
  "mark-all-read": (store) => {
    const state = store.getState();
    const unreadIds = state.notifications.filter((n) => !n.read).map((n) => n.id);
    if (state.user) return markAllNotificationsRead(state.user.uid, unreadIds);
  },
  "open-notif": (store, el) => {
    const state = store.getState();
    const notifId = el.dataset.notifId ?? "";
    const slug = el.dataset.slug ?? "";
    if (state.user && notifId && el.dataset.unread === "true") {
      void markNotificationRead(state.user.uid, notifId);
    }
    store.setState((prev) => ({ ...prev, notifPanelOpen: false }));
    if (slug) location.hash = `#/work/${slug}`;
  },
  "toggle-creator": (store) => handleToggleWatcher(store, "creator"),
  "toggle-follower": (store) => handleToggleWatcher(store, "follower"),
  "toggle-star": (store) => handleToggleStar(store),
  "reload-frame": (store) => {
    store.setState((prev) => ({ ...prev, refreshNonce: Date.now() }));
  },
  "pick-category": (store, el) => {
    const category = /** @type {TopLevelCommentCategory} */ (el.dataset.category ?? "praise");
    store.setState((prev) => ({ ...prev, commentCategory: category }));
  },
  "filter-comments": (store, el) => {
    const filter = /** @type {CommentFilter} */ (el.dataset.filter ?? "all");
    store.setState((prev) => ({ ...prev, commentFilter: filter }));
  },
  "toggle-reply": (store, el) => {
    const id = el.dataset.commentId ?? null;
    store.setState((prev) => ({
      ...prev,
      activeReplyParentId: prev.activeReplyParentId === id ? null : id,
    }));
  },
  "cancel-reply": (store) => {
    store.setState((prev) => ({ ...prev, activeReplyParentId: null }));
  },
  "toggle-resolve": (store, el) => handleToggleResolve(store, el.dataset.commentId ?? ""),
  "dismiss-toast": (_store, el) => dismissToast(el),
};

/**
 * Menghubungkan seluruh event interaksi DOM menggunakan satu AbortSignal terpusat.
 * @param {StoreApi} store
 * @param {AbortSignal} signal
 */
export function bindAppActions(store, signal) {
  document.addEventListener(
    "click",
    (event) => {
      if (!(event.target instanceof Element)) return;
      const actionEl = event.target.closest("[data-action]");
      if (!(actionEl instanceof HTMLElement)) return;
      const handler = CLICK_HANDLERS[actionEl.dataset.action ?? ""];
      if (!handler) return;
      void Promise.resolve(handler(store, actionEl)).catch((err) => {
        const msg = err instanceof Error ? err.message : "Aksi gagal diproses.";
        showToast("Gagal", msg, "error");
      });
    },
    { signal },
  );

  document.addEventListener(
    "input",
    (event) => {
      const target = event.target;
      if (target instanceof HTMLTextAreaElement && target.dataset.ref === "comment-input") {
        store.setState((prev) => ({ ...prev, commentText: target.value }));
      }
    },
    { signal },
  );

  document.addEventListener(
    "submit",
    (event) => {
      const formEl = event.target;
      if (!(formEl instanceof HTMLFormElement) || !formEl.dataset.action) return;
      event.preventDefault();
      void handleSubmitFormAction(store, formEl).catch((err) => {
        const msg = err instanceof Error ? err.message : "Gagal mengirim.";
        showToast("Gagal", msg, "error");
      });
    },
    { signal },
  );

  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!store.getState().notifPanelOpen || !(event.target instanceof Node)) return;
      const container = document.querySelector('[data-ui="notif-container"]');
      if (container && !container.contains(event.target)) {
        store.setState((prev) => ({ ...prev, notifPanelOpen: false }));
      }
    },
    { signal },
  );

  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && store.getState().notifPanelOpen) {
        store.setState((prev) => ({ ...prev, notifPanelOpen: false }));
      }
    },
    { signal },
  );
}
