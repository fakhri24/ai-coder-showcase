import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from '@/shared/lib/firebase'
import type { AppNotification, NotificationFanOutPayload } from '../types'

function sanitizePhotoUrl(url: string | null): string | null {
  if (!url) return null
  if (url.length <= 500 && (url.startsWith('https://') || url.startsWith('http://'))) {
    return url
  }
  return null
}

function truncatePreview(text: string): string {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (!normalized) return '-'
  if (normalized.length <= 180) return normalized
  return `${normalized.slice(0, 177)}...`
}

export function subscribeToNotifications(
  uid: string,
  onChange: (notifications: AppNotification[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const notifQuery = query(collection(db, 'users', uid, 'notifications'), orderBy('createdAt', 'desc'), limit(30))

  return onSnapshot(
    notifQuery,
    (snapshot) => {
      onChange(
        snapshot.docs.map((docSnap) => {
          const data = docSnap.data()
          return {
            id: docSnap.id,
            recipientUid: (data.recipientUid as string) ?? uid,
            senderUid: (data.senderUid as string) ?? '',
            senderName: (data.senderName as string) ?? 'Seseorang',
            senderPhotoUrl: (data.senderPhotoUrl as string | null) ?? null,
            workSlug: (data.workSlug as string) ?? '',
            workTitle: (data.workTitle as string) ?? '',
            commentId: (data.commentId as string) ?? '',
            type: (data.type as AppNotification['type']) ?? 'comment',
            category: (data.category as AppNotification['category']) ?? 'praise',
            previewText: (data.previewText as string) ?? '',
            read: Boolean(data.read),
            createdAt: (data.createdAt as AppNotification['createdAt']) ?? null,
          }
        }),
      )
    },
    onError,
  )
}

export async function fanOutNotifications(
  recipientUids: string[],
  payload: NotificationFanOutPayload,
): Promise<void> {
  const uniqueRecipients = Array.from(new Set(recipientUids)).filter(
    (uid) => Boolean(uid) && uid !== payload.senderUid,
  )

  if (uniqueRecipients.length === 0) return

  const safeSenderName = (payload.senderName.trim() || 'Anonim').slice(0, 80)
  const safePhotoUrl = sanitizePhotoUrl(payload.senderPhotoUrl)
  const safeWorkSlug = payload.workSlug.trim().slice(0, 100)
  const safeWorkTitle = (payload.workTitle.trim() || safeWorkSlug).slice(0, 120)
  const safeCommentId = payload.commentId.trim().slice(0, 128)
  const safePreviewText = truncatePreview(payload.previewText)

  const batch = writeBatch(db)
  for (const recipientUid of uniqueRecipients) {
    const notifRef = doc(collection(db, 'users', recipientUid, 'notifications'))
    batch.set(notifRef, {
      recipientUid,
      senderUid: payload.senderUid,
      senderName: safeSenderName,
      senderPhotoUrl: safePhotoUrl,
      workSlug: safeWorkSlug,
      workTitle: safeWorkTitle,
      commentId: safeCommentId,
      type: payload.type,
      category: payload.category,
      previewText: safePreviewText,
      read: false,
      createdAt: serverTimestamp(),
    })
  }

  await batch.commit()
}

export async function markNotificationRead(uid: string, notifId: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid, 'notifications', notifId), { read: true })
}

export async function markAllNotificationsRead(uid: string, unreadIds: string[]): Promise<void> {
  if (unreadIds.length === 0) return

  const batch = writeBatch(db)
  for (const notifId of unreadIds) {
    batch.update(doc(db, 'users', uid, 'notifications', notifId), { read: true })
  }
  await batch.commit()
}
