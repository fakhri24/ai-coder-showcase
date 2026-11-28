import { Link } from 'react-router-dom'
import styles from './WorkHeader.module.css'
import { WatchWorkButtons, useWorkWatchers } from '@/features/notifications'
import { StarButton } from '@/features/star-rating'
import type { WorkMeta } from '@/features/works-registry'

export function WorkHeader({ work }: { work: WorkMeta }) {
  const { myRole, updating, toggleRole, creatorNames } = useWorkWatchers(work.slug)

  return (
    <header className={styles.header}>
      <Link to="/" className={styles.backLink}>
        ← Kembali ke galeri
      </Link>
      <div className={styles.row}>
        <div>
          <h1 className={styles.title}>{work.title}</h1>
          <p className={styles.authors}>oleh {work.authorNames.join(', ')}</p>
          {creatorNames.length > 0 && (
            <p className={styles.watchingNote}>🔔 Pembuat aktif memantau komentar</p>
          )}
        </div>
        <div className={styles.actions}>
          <WatchWorkButtons myRole={myRole} updating={updating} onToggleRole={toggleRole} />
          <StarButton workId={work.slug} />
        </div>
      </div>
    </header>
  )
}
