import { HashRouter, Link } from 'react-router-dom'
import styles from './App.module.css'
import { AuthProvider } from './providers/AuthProvider'
import { AppRoutes } from './routes'
import { SignInButton, UserMenu, useAuth } from '@/features/auth'
import { NotificationBell } from '@/features/notifications'

function TopBar() {
  const { user, loading } = useAuth()

  return (
    <header className={styles.topBar}>
      <Link to="/" className={styles.brand}>
        AI Coder Showcase
      </Link>
      {!loading && (
        <div className={styles.actions}>
          {user ? (
            <>
              <NotificationBell />
              <UserMenu />
            </>
          ) : (
            <SignInButton />
          )}
        </div>
      )}
    </header>
  )
}

export function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <TopBar />
        <main>
          <AppRoutes />
        </main>
      </HashRouter>
    </AuthProvider>
  )
}
