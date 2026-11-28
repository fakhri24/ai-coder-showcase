import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '@/features/auth'
import {
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNotifications,
} from '../services/notificationsService'
import type { AppNotification } from '../types'

function playNotificationTone() {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, now)
    osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.09)
    gain.gain.setValueAtTime(0.06, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.19)
    osc.onended = () => {
      void ctx.close()
    }
  } catch {
    // Ignore autoplay or Web Audio restrictions
  }
}

export function useNotifications() {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const initializedRef = useRef(false)
  const seenIdsRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    initializedRef.current = false
    seenIdsRef.current.clear()

    if (!user) {
      setNotifications([])
      return
    }

    return subscribeToNotifications(
      user.uid,
      (next) => {
        if (!initializedRef.current) {
          for (const item of next) {
            seenIdsRef.current.add(item.id)
          }
          initializedRef.current = true
        } else {
          let hasNewUnread = false
          for (const item of next) {
            if (!seenIdsRef.current.has(item.id)) {
              seenIdsRef.current.add(item.id)
              if (!item.read) {
                hasNewUnread = true
              }
            }
          }
          if (hasNewUnread) {
            playNotificationTone()
          }
        }
        setNotifications(next)
      },
      (error) => {
        console.error('Gagal memuat notifikasi:', error)
      },
    )
  }, [user])

  const unreadIds = useMemo(
    () => notifications.filter((item) => !item.read).map((item) => item.id),
    [notifications],
  )

  const markRead = useCallback(
    async (notifId: string) => {
      if (!user) return
      await markNotificationRead(user.uid, notifId)
    },
    [user],
  )

  const markAllRead = useCallback(async () => {
    if (!user || unreadIds.length === 0) return
    await markAllNotificationsRead(user.uid, unreadIds)
  }, [user, unreadIds])

  return {
    notifications,
    unreadCount: unreadIds.length,
    markRead,
    markAllRead,
  }
}
