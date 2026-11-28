import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from '@/shared/lib/firebase'
import type { Watcher, WatcherRole } from '../types'

export function subscribeToWatchers(
  workId: string,
  onChange: (watchers: Watcher[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const watchersRef = collection(db, 'works', workId, 'watchers')

  return onSnapshot(
    watchersRef,
    (snapshot) => {
      onChange(
        snapshot.docs.map((docSnap) => {
          const data = docSnap.data()
          return {
            uid: (data.uid as string) ?? docSnap.id,
            role: data.role === 'creator' ? 'creator' : 'follower',
            displayName: (data.displayName as string) ?? 'Pengguna',
            workSlug: (data.workSlug as string) ?? workId,
            createdAt: (data.createdAt as Watcher['createdAt']) ?? null,
          }
        }),
      )
    },
    onError,
  )
}

export async function setWatcherRole(
  workId: string,
  user: { uid: string; displayName: string },
  role: WatcherRole,
  hasExisting: boolean,
): Promise<void> {
  const watcherRef = doc(db, 'works', workId, 'watchers', user.uid)
  const safeName = (user.displayName.trim() || 'Pengguna').slice(0, 80)

  if (hasExisting) {
    await updateDoc(watcherRef, {
      role,
      displayName: safeName,
    })
    return
  }

  await setDoc(watcherRef, {
    uid: user.uid,
    role,
    displayName: safeName,
    workSlug: workId,
    createdAt: serverTimestamp(),
  })
}

export async function removeWatcher(workId: string, uid: string): Promise<void> {
  await deleteDoc(doc(db, 'works', workId, 'watchers', uid))
}
