import { useState } from 'react'
import type { FormEvent } from 'react'
import styles from './CommentItem.module.css'
import { useAuth } from '@/features/auth'
import { formatDate } from '@/shared/utils/formatDate'
import type { Comment, TopLevelCommentCategory } from '../types'

const CATEGORY_BADGES: Record<TopLevelCommentCategory, { label: string }> = {
  bug: { label: '🐛 Bug' },
  suggestion: { label: '💡 Saran' },
  praise: { label: '⭐ Apresiasi' },
}

interface CommentItemProps {
  comment: Comment
  replies: Comment[]
  creatorUids: Set<string>
  onReply: (parentId: string, text: string, threadParticipantUids: string[]) => Promise<void>
  onToggleResolve: (comment: Comment) => Promise<void>
}

export function CommentItem({
  comment,
  replies,
  creatorUids,
  onReply,
  onToggleResolve,
}: CommentItemProps) {
  const { user } = useAuth()
  const [replyOpen, setReplyOpen] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [submittingReply, setSubmittingReply] = useState(false)
  const [togglingResolve, setTogglingResolve] = useState(false)

  const isAuthorCreator = creatorUids.has(comment.authorUid)
  const canResolve =
    Boolean(user) &&
    (comment.category === 'bug' || comment.category === 'suggestion') &&
    (creatorUids.has(user!.uid) || user!.uid === comment.authorUid)

  const categoryBadge =
    comment.category === 'reply' ? null : CATEGORY_BADGES[comment.category]

  const initial = (comment.authorName.trim().charAt(0) || '?').toUpperCase()

  const handleReplySubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!replyText.trim()) return

    setSubmittingReply(true)
    try {
      const threadParticipantUids = [
        comment.authorUid,
        ...replies.map((reply) => reply.authorUid),
      ]
      await onReply(comment.id, replyText.trim(), threadParticipantUids)
      setReplyText('')
      setReplyOpen(false)
    } finally {
      setSubmittingReply(false)
    }
  }

  const handleResolveClick = async () => {
    setTogglingResolve(true)
    try {
      await onToggleResolve(comment)
    } finally {
      setTogglingResolve(false)
    }
  }

  return (
    <li className={styles.item} data-resolved={comment.resolved}>
      <div className={styles.row}>
        {comment.authorPhotoUrl ? (
          <img className={styles.avatar} src={comment.authorPhotoUrl} alt="" />
        ) : (
          <span className={styles.avatarFallback} aria-hidden="true">
            {initial}
          </span>
        )}

        <div className={styles.body}>
          <div className={styles.meta}>
            <span className={styles.author}>{comment.authorName}</span>
            {isAuthorCreator && <span className={styles.creatorBadge}>Pembuat Karya</span>}
            {categoryBadge && (
              <span className={styles.categoryBadge} data-category={comment.category}>
                {categoryBadge.label}
              </span>
            )}
            {comment.resolved && (
              <span className={styles.resolvedBadge}>
                ✅ Sudah Diperbaiki{comment.resolvedByName ? ` · ${comment.resolvedByName}` : ''}
              </span>
            )}
            <span className={styles.date}>{formatDate(comment.createdAt) || 'Baru saja'}</span>
          </div>

          <p className={styles.text}>{comment.text}</p>

          {user && (
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.actionButton}
                onClick={() => setReplyOpen((prev) => !prev)}
              >
                {replyOpen ? 'Tutup Balasan' : '💬 Balas'}
              </button>

              {canResolve && (
                <button
                  type="button"
                  className={styles.resolveButton}
                  data-resolved={comment.resolved}
                  disabled={togglingResolve}
                  onClick={() => void handleResolveClick()}
                >
                  {comment.resolved ? 'Buka Kembali' : '✅ Tandai Diperbaiki'}
                </button>
              )}
            </div>
          )}

          {replyOpen && user && (
            <form className={styles.replyForm} onSubmit={(event) => void handleReplySubmit(event)}>
              <textarea
                className={styles.replyInput}
                value={replyText}
                onChange={(event) => setReplyText(event.target.value)}
                placeholder={`Balas ${comment.authorName}...`}
                maxLength={1000}
                rows={2}
                required
              />
              <div className={styles.replyActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={() => {
                    setReplyOpen(false)
                    setReplyText('')
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={styles.sendReplyButton}
                  disabled={submittingReply || !replyText.trim()}
                >
                  {submittingReply ? 'Mengirim...' : 'Kirim Balasan'}
                </button>
              </div>
            </form>
          )}

          {replies.length > 0 && (
            <ul className={styles.replyList}>
              {replies.map((reply) => {
                const replyInitial = (reply.authorName.trim().charAt(0) || '?').toUpperCase()
                return (
                  <li key={reply.id} className={styles.replyItem}>
                    {reply.authorPhotoUrl ? (
                      <img className={styles.replyAvatar} src={reply.authorPhotoUrl} alt="" />
                    ) : (
                      <span className={styles.replyAvatarFallback} aria-hidden="true">
                        {replyInitial}
                      </span>
                    )}
                    <div className={styles.replyBody}>
                      <div className={styles.meta}>
                        <span className={styles.author}>{reply.authorName}</span>
                        {creatorUids.has(reply.authorUid) && (
                          <span className={styles.creatorBadge}>Pembuat Karya</span>
                        )}
                        <span className={styles.date}>{formatDate(reply.createdAt) || 'Baru saja'}</span>
                      </div>
                      <p className={styles.text}>{reply.text}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </li>
  )
}
