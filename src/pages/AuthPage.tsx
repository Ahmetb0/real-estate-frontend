import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError, login, register } from '../api/client'
import type {
  LoginRequest,
  RegisterRequest,
  Session,
  User,
} from '../types/models'

type AuthMode = 'login' | 'register'

const MIN_PASSWORD_LENGTH = 8
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function getAuthErrorMessage(mode: AuthMode, error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'The server could not be reached. Please try again.'
  }
  if (mode === 'login' && error.status === 401) {
    return 'Email or password is incorrect.'
  }
  if (mode === 'register' && error.status === 409) {
    return 'Email is already registered.'
  }
  return error.message
}

export interface AuthPageProps {
  onAuthSuccess: (session: Session) => void
  loginUser?: (body: LoginRequest) => Promise<Session>
  registerUser?: (body: RegisterRequest) => Promise<User>
}

export function AuthPage({
  onAuthSuccess,
  loginUser = login,
  registerUser = register,
}: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode)
    setError(null)
    setNotice(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setNotice(null)

    const trimmedEmail = email.trim()
    const trimmedName = fullName.trim()

    if (mode === 'register' && trimmedName === '') {
      setError('Full name is required.')
      return
    }
    if (trimmedEmail === '') {
      setError('Email is required.')
      return
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    if (password === '') {
      setError('Password is required.')
      return
    }
    if (mode === 'register' && password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
      return
    }

    setIsSubmitting(true)
    try {
      if (mode === 'register') {
        await registerUser({
          fullName: trimmedName,
          email: trimmedEmail,
          password,
          role: 'Customer',
        })
        try {
          const session = await loginUser({
            email: trimmedEmail,
            password,
          })
          onAuthSuccess(session)
        } catch {
          setNotice('Account created. Please sign in with your credentials.')
          setMode('login')
        }
      } else {
        const session = await loginUser({
          email: trimmedEmail,
          password,
        })
        onAuthSuccess(session)
      }
    } catch (submitError) {
      setError(getAuthErrorMessage(mode, submitError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-label="Authentication">
        <header className="auth-header">
          <h1>{mode === 'login' ? 'Sign In' : 'Create Account'}</h1>
          <p>
            {mode === 'login'
              ? 'Sign in to book viewings and manage your appointments.'
              : 'Register a Customer account on PropView to schedule property viewings.'}
          </p>
        </header>

        <div className="auth-tabs" role="tablist" aria-label="Account mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab${mode === 'login' ? ' is-active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-tab${mode === 'register' ? ' is-active' : ''}`}
            onClick={() => switchMode('register')}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          {mode === 'register' && (
            <div className="auth-field">
              <label htmlFor="auth-full-name">Full Name</label>
              <input
                id="auth-full-name"
                name="fullName"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Jane Doe"
              />
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="auth-field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={
                mode === 'login' ? 'current-password' : 'new-password'
              }
              aria-describedby={
                mode === 'register' ? 'auth-password-hint' : undefined
              }
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={
                mode === 'register'
                  ? 'At least 8 characters'
                  : 'Enter your password'
              }
            />
            {mode === 'register' && (
              <p id="auth-password-hint" className="auth-hint">
                Must be at least {MIN_PASSWORD_LENGTH} characters. New accounts
                are created with the Customer role.
              </p>
            )}
          </div>

          {error && (
            <p role="alert" className="auth-error">
              {error}
            </p>
          )}

          {notice && (
            <p role="status" className="auth-notice">
              {notice}
            </p>
          )}

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>
      </section>
    </main>
  )
}
