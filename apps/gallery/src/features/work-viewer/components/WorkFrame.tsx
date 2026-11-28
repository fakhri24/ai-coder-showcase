import { useState } from 'react'
import styles from './WorkFrame.module.css'
import type { WorkMeta } from '@/features/works-registry'

function buildExternalSrc(baseUrl: string, nonce: number): string {
  if (nonce <= 0) return baseUrl
  const separator = baseUrl.includes('?') ? '&' : '?'
  return `${baseUrl}${separator}v=${nonce}`
}

export function WorkFrame({ work }: { work: WorkMeta }) {
  const [refreshNonce, setRefreshNonce] = useState(0)

  // Embedded works are built into this same site, so BASE_URL (respecting
  // the gallery's own deploy base path, e.g. "/repo-name/" on a GitHub Pages
  // project site) resolves to /works/{slug}/. External works are hosted on
  // their own domain (e.g. a student's own GitHub Pages) — use that URL as-is,
  // with optional cache-busting query param when manually reloaded.
  const src =
    work.hostingMode === 'external'
      ? buildExternalSrc(work.externalUrl!, refreshNonce)
      : `${import.meta.env.BASE_URL}works/${work.slug}/`

  return (
    <div className={styles.wrapper}>
      <iframe className={styles.frame} src={src} title={work.title} allow="fullscreen; clipboard-write" />
      {work.hostingMode === 'external' && (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.reloadButton}
            onClick={() => setRefreshNonce(Date.now())}
          >
            ↻ Muat ulang versi terbaru
          </button>
          <a className={styles.externalLink} href={work.externalUrl!} target="_blank" rel="noopener noreferrer">
            Buka di tab baru ↗
          </a>
        </div>
      )}
    </div>
  )
}
