import { useCallback, useState } from 'react'
import { useAuth } from '@/features/auth'
import { fanOutNotifications } from '@/features/notifications'
import { postComment } from '../services/commentsService'
import type { CommentCategory } from '../types'

interface PostOptions {
  category?: CommentCategory
  parentId?: string | null
  extraRecipientUids?: string[]
}

export function usePostComment(workId: string, workTitle: string, watcherUids: string[]) {
  const { user } = useAuth()
  const [posting, setPosting] = useState(false)

  const post = useCallback(
    async (text: string, options?: PostOptions) => {
      const trimmed = text.trim()
      if (!user || !trimmed) return

      const category: CommentCategory = options?.category ?? 'praise'
      const parentId = options?.parentId ?? null
      const senderName = user.displayName ?? 'Anonim'

      setPosting(true)
      try {
        const commentId = await postComment(
          workId,
          { uid: user.uid, name: senderName, photoUrl: user.photoURL },
          trimmed,
          { category, parentId },
        )

        try {
          await fanOutNotifications([...watcherUids, ...(options?.extraRecipientUids ?? [])], {
            senderUid: user.uid,
            senderName,
            senderPhotoUrl: user.photoURL,
            workSlug: workId,
            workTitle,
            commentId,
            type: parentId ? 'reply' : 'comment',
            category,
            previewText: trimmed,
          })
        } catch (notifError) {
          console.error('Komentar terkirim, tapi notifikasi gagal dikirim:', notifError)
        }
      } finally {
        setPosting(false)
      }
    },
    [workId, workTitle, watcherUids, user],
  )

  return { post, posting, canPost: !!user }
}
