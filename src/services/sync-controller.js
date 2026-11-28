import { subscribeWorkComments } from "./comments-service.js";
import { playNotificationTone, subscribeUserNotifications } from "./notifications-service.js";
import { subscribeWorkWatchers } from "./watchers-service.js";
import { subscribeUserStar } from "./works-service.js";

/**
 * @typedef {import("../core/app-state.js").AppState} AppState
 * @typedef {{ getState: () => AppState, setState: (updater: (prev: AppState) => AppState) => void }} StoreApi
 */

/**
 * Mengelola seluruh langganan Firestore yang bergantung pada rute detail dan sesi pengguna.
 * @param {StoreApi} store
 * @returns {{ syncDetailListeners: () => void, syncUserNotifications: (uid: string | null) => void }}
 */
export function createSyncController(store) {
  /** @type {AbortController | null} */
  let detailController = null;
  /** @type {AbortController | null} */
  let notifController = null;
  /** @type {Set<string>} */
  const seenNotifIds = new Set();
  let notifBootstrapped = false;

  function syncDetailListeners() {
    detailController?.abort();
    detailController = null;

    const state = store.getState();
    if (state.route.view !== "detail") {
      store.setState((prev) => ({
        ...prev,
        isStarred: false,
        watchers: [],
        comments: [],
        commentsLoading: false,
        activeReplyParentId: null,
      }));
      return;
    }

    detailController = new AbortController();
    const slug = state.route.slug;
    store.setState((prev) => ({ ...prev, commentsLoading: true }));

    subscribeWorkWatchers(
      slug,
      (watchers) => store.setState((prev) => ({ ...prev, watchers })),
      (err) => console.error("Gagal memuat pemantau karya:", err),
      detailController.signal,
    );

    subscribeWorkComments(
      slug,
      (comments) => store.setState((prev) => ({ ...prev, comments, commentsLoading: false })),
      (err) => {
        console.error("Gagal memuat komentar:", err);
        store.setState((prev) => ({ ...prev, commentsLoading: false }));
      },
      detailController.signal,
    );

    if (state.user) {
      subscribeUserStar(
        slug,
        state.user.uid,
        (isStarred) => store.setState((prev) => ({ ...prev, isStarred })),
        (err) => console.error("Gagal memuat status bintang:", err),
        detailController.signal,
      );
    }
  }

  /** @param {string | null} uid */
  function syncUserNotifications(uid) {
    notifController?.abort();
    notifController = null;
    seenNotifIds.clear();
    notifBootstrapped = false;

    if (!uid) {
      store.setState((prev) => ({ ...prev, notifications: [], notifPanelOpen: false }));
      return;
    }

    notifController = new AbortController();
    subscribeUserNotifications(
      uid,
      (notifications) => {
        let hasNewUnread = false;
        for (const item of notifications) {
          if (notifBootstrapped && !seenNotifIds.has(item.id) && !item.read) {
            hasNewUnread = true;
          }
          seenNotifIds.add(item.id);
        }
        notifBootstrapped = true;
        if (hasNewUnread) playNotificationTone();
        store.setState((prev) => ({ ...prev, notifications }));
      },
      (err) => console.error("Gagal memuat notifikasi:", err),
      notifController.signal,
    );
  }

  return { syncDetailListeners, syncUserNotifications };
}
