import { useState } from 'react'
import type { FormEvent } from 'react'
import styles from './CommentForm.module.css'
import { usePostComment } from '../hooks/usePostComment'
import { SignInButton } from '@/features/auth'
import type { TopLevelCommentCategory } from '../types'

const CATEGORY_OPTIONS: {
  id: TopLevelCommentCategory
  label: string
  placeholder: string
}[] = [
  {
    id: 'praise',
    label: '⭐ Apresiasi',
    placeholder: 'Tulis apresiasi atau kesanmu setelah mencoba karya ini...',
  },
  {
    id: 'suggestion',
    label: '💡 Saran',
    placeholder: 'Tulis ide atau saran fitur untuk versi berikutnya (v2.0)...',
  },
  {
    id: 'bug',
    label: '🐛 Bug',
    placeholder: 'Jelaskan bug atau masalah yang kamu temukan (mis. tombol, skor, tampilan HP)...',
  },
]

interface CommentFormProps {
  workId: string
  workTitle: string
  watcherUids: string[]
}

export function CommentForm({ workId, workTitle, watcherUids }: CommentFormProps) {
  const [text, setText] = useState('')
  const [category, setCategory] = useState<TopLevelCommentCategory>('praise')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const { post, posting, canPost } = usePostComment(workId, workTitle, watcherUids)

  if (!canPost) {
    return (
      <div className={styles.signInPrompt}>
        <p>Masuk dengan Google untuk memberi ulasan, saran, atau laporan bug.</p>
        <SignInButton />
      </div>
    )
  }

  const activeOption = CATEGORY_OPTIONS.find((item) => item.id === category) ?? CATEGORY_OPTIONS[0]

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setErrorMsg(null)
    try {
      await post(text, { category, parentId: null })
      setText('')
    } catch (error) {
      console.error('Gagal mengirim komentar:', error)
      setErrorMsg('Gagal mengirim komentar. Coba lagi ya.')
    }
  }

  return (
    <form className={styles.form} onSubmit={(event) => void handleSubmit(event)}>
      <div className={styles.categoryRow} role="group" aria-label="Kategori komentar">
        {CATEGORY_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            className={styles.categoryButton}
            data-category={option.id}
            data-selected={category === option.id}
            aria-pressed={category === option.id}
            onClick={() => setCategory(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>

      <textarea
        className={styles.textarea}
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={activeOption.placeholder}
        maxLength={1000}
        required
      />

      {errorMsg && (
        <p className={styles.error} role="alert">
          {errorMsg}
        </p>
      )}

      <div className={styles.footer}>
        <span className={styles.charCount}>{text.length}/1000</span>
        <button className={styles.submitButton} type="submit" disabled={posting || !text.trim()}>
          {posting ? 'Mengirim...' : 'Kirim'}
        </button>
      </div>
    </form>
  )
}
