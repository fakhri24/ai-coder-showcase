import styles from './WatchWorkButtons.module.css'
import type { WatcherRole } from '../types'

interface WatchWorkButtonsProps {
  myRole: WatcherRole | null
  updating: boolean
  onToggleRole: (role: WatcherRole) => Promise<void>
}

export function WatchWorkButtons({ myRole, updating, onToggleRole }: WatchWorkButtonsProps) {
  const isCreator = myRole === 'creator'
  const isFollower = myRole === 'follower'

  return (
    <div className={styles.group} role="group" aria-label="Pengaturan notifikasi karya">
      <button
        type="button"
        className={styles.button}
        data-active={isCreator}
        data-variant="creator"
        aria-pressed={isCreator}
        disabled={updating}
        onClick={() => void onToggleRole('creator')}
        title="Klik jika kamu pembuat karya ini untuk mendapat notifikasi setiap ada komentar"
      >
        {isCreator ? '✓ Karyaku · Notif Aktif' : '🛠️ Ini Karyaku'}
      </button>

      {!isCreator && (
        <button
          type="button"
          className={styles.button}
          data-active={isFollower}
          data-variant="follower"
          aria-pressed={isFollower}
          disabled={updating}
          onClick={() => void onToggleRole('follower')}
          title="Ikuti karya ini untuk mendapat notifikasi komentar baru"
        >
          {isFollower ? '🔔 Mengikuti' : '🔔 Ikuti Notif'}
        </button>
      )}
    </div>
  )
}
