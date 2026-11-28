import { doc, increment, runTransaction, serverTimestamp } from 'firebase/firestore'
import { db } from '@/shared/lib/firebase'

// Toggles a star via a transaction so the per-user star doc and the
// denormalized starCount on the work doc always move together.
// If the parent works/{workId} doc does not exist yet (e.g. newly added works),
// creates it atomically on the first star.
export async function toggleStar(workId: string, uid: string, currentlyStarred: boolean): Promise<void> {
  const starRef = doc(db, 'works', workId, 'stars', uid)
  const workRef = doc(db, 'works', workId)

  await runTransaction(db, async (tx) => {
    const [starSnap, workSnap] = await Promise.all([tx.get(starRef), tx.get(workRef)])

    if (currentlyStarred) {
      if (!starSnap.exists()) return // already unstarred elsewhere, no-op
      tx.delete(starRef)
      if (workSnap.exists()) {
        tx.update(workRef, { starCount: increment(-1) })
      }
      return
    }

    if (starSnap.exists()) return // already starred elsewhere, no-op
    tx.set(starRef, { uid, workId, createdAt: serverTimestamp() })
    if (workSnap.exists()) {
      tx.update(workRef, { starCount: increment(1) })
    } else {
      tx.set(workRef, { slug: workId, starCount: 1 })
    }
  })
}
