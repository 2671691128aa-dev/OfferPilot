import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/csr/ArrowLeft'
import Brand from '../components/Brand'
import { login, register } from '../services/auth'

type Mode = 'login' | 'register'

export default function Login() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (mode === 'login') {
        await login(username, password)
      } else {
        await register(username, password)
      }
      const from: unknown = state?.from
      navigate(
        typeof from === 'string' &&
          /^\/(create|resume|optimize|analyze|interview|export)(\?|$)/.test(from)
          ? from
          : '/',
        { replace: true },
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败')
    } finally {
      setLoading(false)
    }
  }

  const isRegister = mode === 'register'

  return (
    <main className="auth-layout">
      <div className="auth-shell">
        <div className="auth-brand">
          <Brand />
        </div>
        <section className="auth-form-wrap" aria-labelledby="auth-title">
          <header className="auth-heading">
            <h1 id="auth-title">{isRegister ? '创建账号' : '登录账号'}</h1>
            <p>{isRegister ? '保存你的简历和历史版本。' : '继续编辑你的简历。'}</p>
          </header>
          <form onSubmit={handleSubmit} className="auth-form">
            <div>
              <label htmlFor="username">用户名</label>
              <input
                id="username"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="输入用户名"
                required
                minLength={2}
                maxLength={20}
              />
            </div>
            <div>
              <label htmlFor="password">密码</label>
              <input
                id="password"
                type="password"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={isRegister ? '至少 6 个字符' : '输入密码'}
                required
                minLength={isRegister ? 6 : undefined}
              />
            </div>
            {error && (
              <p role="alert" className="auth-error">
                {error}
              </p>
            )}
            <button className="ui-button ui-button-primary" type="submit" disabled={loading}>
              {loading ? '正在提交…' : isRegister ? '创建账号' : '登录'}
            </button>
          </form>
          <p className="auth-switch">
            {isRegister ? '已有账号？' : '还没有账号？'}
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setMode(isRegister ? 'login' : 'register')
                setPassword('')
                setError('')
              }}
            >
              {isRegister ? '去登录' : '注册账号'}
            </button>
          </p>
        </section>
        <div className="auth-bottom">
          <Link to="/" className="auth-back">
            <ArrowLeftIcon size={15} aria-hidden /> 返回首页
          </Link>
          <details className="auth-help">
            <summary>密码帮助</summary>
            <p>登录后可在账号菜单修改密码。当前账号暂不支持自助找回密码。</p>
          </details>
        </div>
      </div>
    </main>
  )
}
