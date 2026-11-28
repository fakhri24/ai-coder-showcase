import type { Timestamp } from 'firebase/firestore'

export type TopLevelCommentCategory = 'bug' | 'suggestion' | 'praise'

export type CommentCategory = TopLevelCommentCategory | 'reply'

export interface Comment {
  id: string
  authorUid: string
  authorName: string
  authorPhotoUrl: string | null
  text: string
  category: CommentCategory
  parentId: string | null
  resolved: boolean
  resolvedByName: string | null
  resolvedAt: Timestamp | null
  createdAt: Timestamp | null
}
