import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/services/api'
import { useAuthStore } from '@/store/auth-store'
import { Brand } from '@/components/shared/Brand'
import { Button } from '@/components/ui/button'
import { Field, Spinner } from '@/components/ui/common'

export function LoginPage() {
  const session = useAuthStore((s) => s.session)
  const setSession = useAuthStore((s) => s.setSession)
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (session) return <Navigate to="/" replace />

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!username.trim() || !password) {
      setError('Enter your username and password.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const result = await api.login(username.trim(), password)
      setSession(result)
      toast.success('Welcome to WarehouseOS.')
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-form-side">
        <Brand />
        <div className="login-center">
          <div className="eyebrow">YOUR OPERATIONS, IN FOCUS</div>
          <h1>Welcome back.</h1>
          <p>Sign in to your warehouse control system.</p>
          <form className="login-form" onSubmit={submit}>
            <Field label="Username" htmlFor="username">
              <input
                id="username"
                className="input"
                autoComplete="username"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </Field>
            <Field label="Password" htmlFor="password">
              <div className="password-wrap">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="icon-button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>
            {error && <div className="form-error" role="alert">{error}</div>}
            <Button variant="primary" className="login-submit" type="submit" disabled={loading}>
              {loading ? <><Spinner /> Signing in…</> : <>Sign in to workspace <ArrowRight size={16} /></>}
            </Button>
          </form>
          <div className="login-footer">
            <LockKeyhole size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} />
            Secure access for <strong>authorized personnel</strong> only.
          </div>
        </div>
      </div>
      <div className="login-copyright">
        © {new Date().getFullYear()} WarehouseOS <span style={{ margin: '0 7px', color: 'var(--border-strong)' }}>·</span> Warehouse management system
      </div>
    </div>
  )
}
