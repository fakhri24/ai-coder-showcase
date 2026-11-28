/**
 * @typedef {import("./types.js").WorkEntry} WorkEntry
 * @typedef {import("./types.js").AuthUser} AuthUser
 * @typedef {import("./types.js").CommentItem} CommentItem
 * @typedef {import("./types.js").TopLevelCommentCategory} TopLevelCommentCategory
 * @typedef {import("./types.js").WatcherItem} WatcherItem
 * @typedef {import("./types.js").NotificationItem} NotificationItem
 * @typedef {import("./works.js").RouteState} RouteState
 * @typedef {import("./comments.js").CommentFilter} CommentFilter
 * @typedef {{
 *   theme: "light" | "dark",
 *   works: WorkEntry[],
 *   featuredSlugs: string[],
 *   starCounts: Record<string, number>,
 *   route: RouteState,
 *   user: AuthUser | null,
 *   authLoading: boolean,
 *   notifications: NotificationItem[],
 *   notifPanelOpen: boolean,
 *   isStarred: boolean,
 *   refreshNonce: number,
 *   watchers: WatcherItem[],
 *   watchersUpdating: boolean,
 *   comments: CommentItem[],
 *   commentsLoading: boolean,
 *   commentCategory: TopLevelCommentCategory,
 *   commentFilter: CommentFilter,
 *   commentText: string,
 *   commentSubmitting: boolean,
 *   activeReplyParentId: string | null,
 *   errorMessage: string
 * }} AppState
 */

/**
 * Menghasilkan state awal aplikasi galeri.
 * @param {"light" | "dark"} theme
 * @param {RouteState} route
 * @returns {AppState}
 */
export function createInitialState(theme, route) {
  return {
    theme,
    works: [],
    featuredSlugs: [],
    starCounts: {},
    route,
    user: null,
    authLoading: true,
    notifications: [],
    notifPanelOpen: false,
    isStarred: false,
    refreshNonce: 0,
    watchers: [],
    watchersUpdating: false,
    comments: [],
    commentsLoading: false,
    commentCategory: "praise",
    commentFilter: "all",
    commentText: "",
    commentSubmitting: false,
    activeReplyParentId: null,
    errorMessage: "",
  };
}
