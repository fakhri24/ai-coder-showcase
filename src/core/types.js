/**
 * @typedef {"game" | "tool" | "other"} WorkCategory
 * @typedef {"embedded" | "external"} HostingMode
 * @typedef {{
 *   slug: string,
 *   title: string,
 *   description: string,
 *   authorNames: string[],
 *   category: WorkCategory,
 *   thumbnailFile: string,
 *   hostingMode: HostingMode,
 *   externalUrl: string | null
 * }} WorkEntry
 * @typedef {"bug" | "suggestion" | "praise"} TopLevelCommentCategory
 * @typedef {TopLevelCommentCategory | "reply"} CommentCategory
 * @typedef {{
 *   id: string,
 *   authorUid: string,
 *   authorName: string,
 *   authorPhotoUrl: string | null,
 *   text: string,
 *   category: CommentCategory,
 *   parentId: string | null,
 *   resolved: boolean,
 *   resolvedByName: string | null,
 *   resolvedAtMs: number | null,
 *   createdAtMs: number | null
 * }} CommentItem
 * @typedef {"creator" | "follower"} WatcherRole
 * @typedef {{
 *   uid: string,
 *   role: WatcherRole,
 *   displayName: string,
 *   workSlug: string,
 *   createdAtMs: number | null
 * }} WatcherItem
 * @typedef {"comment" | "reply" | "resolved"} NotificationType
 * @typedef {"bug" | "suggestion" | "praise" | "reply"} NotificationCategory
 * @typedef {{
 *   id: string,
 *   recipientUid: string,
 *   senderUid: string,
 *   senderName: string,
 *   senderPhotoUrl: string | null,
 *   workSlug: string,
 *   workTitle: string,
 *   commentId: string,
 *   type: NotificationType,
 *   category: NotificationCategory,
 *   previewText: string,
 *   read: boolean,
 *   createdAtMs: number | null
 * }} NotificationItem
 * @typedef {{ uid: string, displayName: string, photoUrl: string | null }} AuthUser
 */

export {};
