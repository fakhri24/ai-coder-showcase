import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import styles from './NotificationBell.module.css'
import { useNotifications } from '../hooks/useNotifications'
import type { AppNotification } from '../types'
import { formatDate } from '@/shared/utils/formatDate'

const CATEGORY_LABELS: Record<AppNotification['category'], { label: string; tone: string }> = {
  bug: { label: '🐛 Bug', tone: 'bug' },
  suggestion: { label: '💡 Saran', tone: 'suggestion' },
  praise: { label: '⭐ Apresiasi', tone: 'praise' },
  reply: { label: '💬 Balasan', tone: 'reply' },
}

function getActionSummary(notif: AppNotification): string {
  if (notif.type === 'resolved') {
    return `menandai masukanmu selesai di`
  }
  if (notif.type === 'reply') {
    return `membalas diskusi di`
  }
  return `mengomentari`
}

export function NotificationBell() {
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const handleSelect = (notif: AppNotification) => {
    if (!notif.read) {
      void markRead(notif.id)
    }
    setOpen(false)
    navigate(`/work/${notif.workSlug}`)
    window.setTimeout(() => {
      document.getElementById('comments-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 150)
  }

  const badgeText = unreadCount > 9 ? '9+' : String(unreadCount)

  return (
    <div className={styles.container} ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={unreadCount > 0 ? `Notifikasi, ${unreadCount} belum dibaca` : 'Notifikasi'}
        onClick={() => setOpen((prev) => !prev)}
      >
        <svg
          className={styles.bellIcon}
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className={styles.badge} aria-hidden="true">
            {badgeText}
          </span>
        )}
      </button>

      {open && (
        <div id={panelId} className={styles.panel} role="region" aria-label="Daftar notifikasi">
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle}>Notifikasi</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                className={styles.markAllButton}
                onClick={() => void markAllRead()}
              >
                Tandai semua dibaca
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className={styles.empty}>
              Belum ada notifikasi. Buka halaman karyamu lalu klik <strong>Ini Karyaku</strong> supaya langsung
              tahu saat teman memberi masukan.
            </p>
          ) : (
            <ul className={styles.list}>
              {notifications.map((notif) => {
                const badge =
                  notif.type === 'resolved'
                    ? { label: '✅ Diperbaiki', tone: 'resolved' }
                    : CATEGORY_LABELS[notif.category]
                const initial = (notif.senderName.trim().charAt(0) || '?').toUpperCase()

                return (
                  <li key={notif.id} className={styles.item}>
                    <button
                      type="button"
                      className={styles.itemButton}
                      data-unread={!notif.read}
                      onClick={() => handleSelect(notif)}
                    >
                      {notif.senderPhotoUrl ? (
                        <img className={styles.avatar} src={notif.senderPhotoUrl} alt="" />
                      ) : (
                        <span className={styles.avatarFallback} aria-hidden="true">
                          {initial}
                        </span>
                      )}

                      <div className={styles.itemBody}>
                        <div className={styles.itemTop}>
                          <span className={styles.tag} data-tone={badge.tone}>
                            {badge.label}
                          </span>
                          <span className={styles.date}>{formatDate(notif.createdAt) || 'Baru saja'}</span>
                        </div>
                        <p className={styles.summary}>
                          <strong>{notif.senderName}</strong> {getActionSummary(notif)}{' '}
                          <strong>{notif.workTitle}</strong>
                        </p>
                        <p className={styles.preview}>{notif.previewText}</p>
                      </div>

                      {!notif.read && <span className={styles.unreadDot} aria-hidden="true" />}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
