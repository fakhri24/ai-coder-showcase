import type { Timestamp } from 'firebase/firestore'

export type WatcherRole = 'creator' | 'follower'

export interface Watcher {
  uid: string
  role: WatcherRole
  displayName: string
  workSlug: string
  createdAt: Timestamp | null
}

export type NotificationType = 'comment' | 'reply' | 'resolved'

export type NotificationCategory = 'bug' | 'suggestion' | 'praise' | 'reply'

export interface AppNotification {
  id: string
  recipientUid: string
  senderUid: string
  senderName: string
  senderPhotoUrl: string | null
  workSlug: string
  workTitle: string
  commentId: string
  type: NotificationType
  category: NotificationCategory
  previewText: string
  read: boolean
  createdAt: Timestamp | null
}

export interface NotificationFanOutPayload {
  senderUid: string
  senderName: string
  senderPhotoUrl: string | null
  workSlug: string
  workTitle: string
  commentId: string
  type: NotificationType
  category: NotificationCategory
  previewText: string
}
