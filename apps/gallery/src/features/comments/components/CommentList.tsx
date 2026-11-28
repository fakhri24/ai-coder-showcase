import styles from './CommentList.module.css'
import { CommentItem } from './CommentItem'
import type { Comment } from '../types'

interface CommentListProps {
  comments: Comment[]
  repliesByParentId: Map<string, Comment[]>
  creatorUids: Set<string>
  emptyMessage?: string
  onReply: (parentId: string, text: string, threadParticipantUids: string[]) => Promise<void>
  onToggleResolve: (comment: Comment) => Promise<void>
}

export function CommentList({
  comments,
  repliesByParentId,
  creatorUids,
  emptyMessage = 'Belum ada komentar. Jadilah yang pertama!',
  onReply,
  onToggleResolve,
}: CommentListProps) {
  if (comments.length === 0) {
    return <p className={styles.empty}>{emptyMessage}</p>
  }

  return (
    <ul className={styles.list}>
      {comments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          replies={repliesByParentId.get(comment.id) ?? []}
          creatorUids={creatorUids}
          onReply={onReply}
          onToggleResolve={onToggleResolve}
        />
      ))}
    </ul>
  )
}
