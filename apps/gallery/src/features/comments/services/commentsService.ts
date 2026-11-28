import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from '@/shared/lib/firebase'
import type { Comment, CommentCategory } from '../types'

function sanitizePhotoUrl(url: string | null): string | null {
  if (!url) return null
  if (url.length <= 500 && (url.startsWith('https://') || url.startsWith('http://'))) {
    return url
  }
  return null
}

function normalizeCategory(raw: unknown): CommentCategory {
  if (raw === 'bug' || raw === 'suggestion' || raw === 'praise' || raw === 'reply') {
    return raw
  }
  return 'praise'
}

export function subscribeToComments(
  workId: string,
  onChange: (comments: Comment[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const commentsQuery = query(collection(db, 'works', workId, 'comments'), orderBy('createdAt', 'desc'))

  return onSnapshot(
    commentsQuery,
    (snapshot) => {
      onChange(
        snapshot.docs.map((docSnap) => {
          const data = docSnap.data()
          return {
            id: docSnap.id,
            authorUid: data.authorUid as string,
            authorName: data.authorName as string,
            authorPhotoUrl: (data.authorPhotoUrl as string | null) ?? null,
            text: data.text as string,
            category: normalizeCategory(data.category),
            parentId: (data.parentId as string | null | undefined) ?? null,
            resolved: Boolean(data.resolved),
            resolvedByName: (data.resolvedByName as string | null | undefined) ?? null,
            resolvedAt: (data.resolvedAt as Comment['resolvedAt']) ?? null,
            createdAt: (data.createdAt as Comment['createdAt']) ?? null,
          }
        }),
      )
    },
    onError,
  )
}

export async function postComment(
  workId: string,
  author: { uid: string; name: string; photoUrl: string | null },
  text: string,
  options: { category: CommentCategory; parentId: string | null },
): Promise<string> {
  const docRef = await addDoc(collection(db, 'works', workId, 'comments'), {
    authorUid: author.uid,
    authorName: (author.name.trim() || 'Anonim').slice(0, 80),
    authorPhotoUrl: sanitizePhotoUrl(author.photoUrl),
    text,
    category: options.category,
    parentId: options.parentId,
    resolved: false,
    resolvedByName: null,
    resolvedAt: null,
    createdAt: serverTimestamp(),
  })
  return docRef.id
}

export async function setCommentResolved(
  workId: string,
  commentId: string,
  resolved: boolean,
  resolverName: string,
): Promise<void> {
  await updateDoc(doc(db, 'works', workId, 'comments', commentId), {
    resolved,
    resolvedByName: resolved ? (resolverName.trim() || 'Pembuat Karya').slice(0, 80) : null,
    resolvedAt: resolved ? serverTimestamp() : null,
  })
}
