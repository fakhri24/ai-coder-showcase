import { useCallback, useEffect, useMemo, useState } from 'react'
import { signInWithGoogle, useAuth } from '@/features/auth'
import { removeWatcher, setWatcherRole, subscribeToWatchers } from '../services/watchersService'
import type { Watcher, WatcherRole } from '../types'

export function useWorkWatchers(workId: string) {
  const { user } = useAuth()
  const [watchers, setWatchers] = useState<Watcher[]>([])
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    return subscribeToWatchers(
      workId,
      (next) => setWatchers(next),
      (error) => console.error('Gagal memuat pemantau karya:', error),
    )
  }, [workId])

  const { creatorUids, watcherUids, creatorNames, myRole } = useMemo(() => {
    const creators = new Set<string>()
    const names: string[] = []
    const uids: string[] = []
    let currentRole: WatcherRole | null = null

    for (const watcher of watchers) {
      uids.push(watcher.uid)
      if (watcher.role === 'creator') {
        creators.add(watcher.uid)
        names.push(watcher.displayName)
      }
      if (user && watcher.uid === user.uid) {
        currentRole = watcher.role
      }
    }

    return {
      creatorUids: creators,
      watcherUids: uids,
      creatorNames: names,
      myRole: currentRole,
    }
  }, [watchers, user])

  const toggleRole = useCallback(
    async (targetRole: WatcherRole) => {
      if (!user) {
        await signInWithGoogle()
        return
      }
      setUpdating(true)
      try {
        if (myRole === targetRole) {
          await removeWatcher(workId, user.uid)
        } else {
          await setWatcherRole(
            workId,
            { uid: user.uid, displayName: user.displayName ?? 'Pengguna' },
            targetRole,
            myRole !== null,
          )
        }
      } finally {
        setUpdating(false)
      }
    },
    [workId, user, myRole],
  )

  return {
    watchers,
    creatorUids,
    watcherUids,
    creatorNames,
    myRole,
    updating,
    toggleRole,
  }
}
