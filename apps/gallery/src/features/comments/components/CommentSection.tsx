import { useMemo, useState } from 'react'
import styles from './CommentSection.module.css'
import { CommentForm } from './CommentForm'
import { CommentList } from './CommentList'
import { useComments } from '../hooks/useComments'
import { usePostComment } from '../hooks/usePostComment'
import { setCommentResolved } from '../services/commentsService'
import type { Comment, TopLevelCommentCategory } from '../types'
import { useAuth } from '@/features/auth'
import { fanOutNotifications, useWorkWatchers } from '@/features/notifications'
import { Spinner } from '@/shared/components/Spinner'

type FilterOption = 'all' | TopLevelCommentCategory

function getTimeSortValue(comment: Comment): number {
  if (!comment.createdAt) return Number.MAX_SAFE_INTEGER
  return comment.createdAt.seconds * 1000 + Math.floor(comment.createdAt.nanoseconds / 1_000_000)
}

export function CommentSection({ workId, workTitle }: { workId: string; workTitle: string }) {
  const { user } = useAuth()
  const { comments, loading } = useComments(workId)
  const { creatorUids, watcherUids } = useWorkWatchers(workId)
  const { post } = usePostComment(workId, workTitle, watcherUids)
  const [filter, setFilter] = useState<FilterOption>('all')

  const { topLevel, repliesByParentId, counts, issueStats } = useMemo(() => {
    const roots: Comment[] = []
    const replyMap = new Map<string, Comment[]>()
    const nextCounts: Record<FilterOption, number> = {
      all: 0,
      bug: 0,
      suggestion: 0,
      praise: 0,
    }
    let totalActionable = 0
    let resolvedActionable = 0

    for (const item of comments) {
      if (item.parentId) {
        const list = replyMap.get(item.parentId) ?? []
        list.push(item)
        replyMap.set(item.parentId, list)
      } else {
        roots.push(item)
        nextCounts.all += 1
        if (item.category === 'bug' || item.category === 'suggestion' || item.category === 'praise') {
          nextCounts[item.category] += 1
        }
        if (item.category === 'bug' || item.category === 'suggestion') {
          totalActionable += 1
          if (item.resolved) resolvedActionable += 1
        }
      }
    }

    for (const [parentId, list] of replyMap) {
      list.sort((a, b) => getTimeSortValue(a) - getTimeSortValue(b))
      replyMap.set(parentId, list)
    }

    return {
      topLevel: roots,
      repliesByParentId: replyMap,
      counts: nextCounts,
      issueStats: { total: totalActionable, resolved: resolvedActionable },
    }
  }, [comments])

  const filteredComments = useMemo(() => {
    if (filter === 'all') return topLevel
    return topLevel.filter((item) => item.category === filter)
  }, [topLevel, filter])

  const handleReply = async (parentId: string, text: string, threadParticipantUids: string[]) => {
    await post(text, {
      category: 'reply',
      parentId,
      extraRecipientUids: threadParticipantUids,
    })
  }

  const handleToggleResolve = async (comment: Comment) => {
    if (!user) return
    const nextResolved = !comment.resolved
    const resolverName = user.displayName ?? 'Pembuat Karya'
    await setCommentResolved(workId, comment.id, nextResolved, resolverName)

    if (nextResolved && comment.authorUid !== user.uid) {
      try {
        await fanOutNotifications([comment.authorUid], {
          senderUid: user.uid,
          senderName: resolverName,
          senderPhotoUrl: user.photoURL,
          workSlug: workId,
          workTitle,
          commentId: comment.id,
          type: 'resolved',
          category: comment.category,
          previewText: comment.text,
        })
      } catch (error) {
        console.error('Gagal mengirim notifikasi status selesai:', error)
      }
    }
  }

  const emptyMessage =
    filter === 'all'
      ? 'Belum ada komentar. Jadilah yang pertama memberi masukan!'
      : 'Belum ada komentar pada kategori ini.'

  return (
    <section id="comments-section" className={styles.section}>
      <div className={styles.headerRow}>
        <h2 className={styles.heading}>Komentar &amp; Masukan</h2>
        {issueStats.total > 0 && (
          <span className={styles.resolvedSummary}>
            ✅ {issueStats.resolved}/{issueStats.total} dituntaskan
          </span>
        )}
      </div>

      <CommentForm workId={workId} workTitle={workTitle} watcherUids={watcherUids} />

      {topLevel.length > 0 && (
        <div className={styles.filterRow} role="group" aria-label="Filter kategori komentar">
          <button
            type="button"
            className={styles.filterButton}
            data-active={filter === 'all'}
            aria-pressed={filter === 'all'}
            onClick={() => setFilter('all')}
          >
            Semua ({counts.all})
          </button>
          <button
            type="button"
            className={styles.filterButton}
            data-active={filter === 'bug'}
            aria-pressed={filter === 'bug'}
            onClick={() => setFilter('bug')}
          >
            🐛 Bug ({counts.bug})
          </button>
          <button
            type="button"
            className={styles.filterButton}
            data-active={filter === 'suggestion'}
            aria-pressed={filter === 'suggestion'}
            onClick={() => setFilter('suggestion')}
          >
            💡 Saran ({counts.suggestion})
          </button>
          <button
            type="button"
            className={styles.filterButton}
            data-active={filter === 'praise'}
            aria-pressed={filter === 'praise'}
            onClick={() => setFilter('praise')}
          >
            ⭐ Apresiasi ({counts.praise})
          </button>
        </div>
      )}

      {loading ? (
        <Spinner />
      ) : (
        <CommentList
          comments={filteredComments}
          repliesByParentId={repliesByParentId}
          creatorUids={creatorUids}
          emptyMessage={emptyMessage}
          onReply={handleReply}
          onToggleResolve={handleToggleResolve}
        />
      )}
    </section>
  )
}
