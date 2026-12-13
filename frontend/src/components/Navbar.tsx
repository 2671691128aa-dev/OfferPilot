import { useState, useEffect } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRightIcon } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { ListIcon } from '@phosphor-icons/react/dist/csr/List'
import { UserCircleIcon } from '@phosphor-icons/react/dist/csr/UserCircle'
import { XIcon } from '@phosphor-icons/react/dist/csr/X'
import { changePassword, deleteAccount, getUser, logout } from '../services/auth'
import Brand from './Brand'

const navLinks = [
  { path: '/', label: '首页' },
  { path: '/create', label: 'AI简历' },
  { path: '/optimize', label: '简历优化' },
  { path: '/analyze', label: '岗位分析' },
  { path: '/interview', label: '模拟面试' },
  { path: '/export', label: '导出' },
]

export default function Navbar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [accountAction, setAccountAction] = useState<'password' | 'delete' | null>(null)
  const [accountError, setAccountError] = useState('')
  const [accountBusy, setAccountBusy] = useState(false)
  const user = getUser()

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  const openAccount = (action: 'password' | 'delete', trigger: HTMLButtonElement) => {
    trigger.closest('details')?.removeAttribute('open')
    setAccountError('')
    setAccountAction(action)
  }

  const submitAccountAction = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const password = String(fields.get('currentPassword'))
    setAccountBusy(true)
    setAccountError('')
    try {
      if (accountAction === 'delete') await deleteAccount(password)
      else {
        await changePassword(password, String(fields.get('newPassword')))
        await logout()
      }
      setAccountAction(null)
      navigate('/login', { replace: true })
    } catch (error) {
      setAccountError(error instanceof Error ? error.message : '账号操作失败')
    } finally {
      setAccountBusy(false)
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
      setMobileOpen(false)
      navigate('/login')
    } catch (error) {
      setAccountError(error instanceof Error ? error.message : '退出失败，请重试')
    }
  }

  return (
    <header className="site-header">
      <div className="page-width site-header-inner">
        <Brand />
        <nav className="site-nav" aria-label="主导航">
          {navLinks.map((link) => (
            <NavLink key={link.path} to={link.path} end={link.path === '/'}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="site-header-actions">
          {user ? (
            <details className="account-menu">
              <summary>
                <UserCircleIcon size={21} />
                <span>{user.username}</span>
              </summary>
              <div className="account-menu-panel">
                <button
                  type="button"
                  onClick={(event) => openAccount('password', event.currentTarget)}
                >
                  修改密码
                </button>
                <button type="button" onClick={handleLogout}>
                  退出登录
                </button>
                <button
                  type="button"
                  className="text-error"
                  onClick={(event) => openAccount('delete', event.currentTarget)}
                >
                  删除账号
                </button>
              </div>
            </details>
          ) : (
            <Link to="/login" className="ui-button ui-button-nav">
              登录 <ArrowRightIcon size={15} />
            </Link>
          )}
          <button
            type="button"
            className="site-menu-toggle"
            onClick={() => setMobileOpen((previous) => !previous)}
            aria-label={mobileOpen ? '关闭导航菜单' : '打开导航菜单'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
          >
            {mobileOpen ? <XIcon size={22} /> : <ListIcon size={23} />}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <nav className="page-width site-mobile-nav" id="mobile-nav" aria-label="移动端导航">
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              end={link.path === '/'}
              onClick={() => setMobileOpen(false)}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      )}
      {accountAction && (
        <form
          key={accountAction}
          onSubmit={submitAccountAction}
          className="mx-auto max-w-md space-y-3 rounded-xl border border-border bg-card p-5 shadow-lg"
        >
          <h2 className="font-semibold">{accountAction === 'delete' ? '删除账号' : '修改密码'}</h2>
          {accountAction === 'delete' && (
            <p className="text-sm text-ink-muted">此操作会永久删除账号、简历和历史版本。</p>
          )}
          <label className="block text-sm">
            当前密码
            <input
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
              className="mt-1 block w-full rounded-lg border border-border px-3 py-2"
            />
          </label>
          {accountAction === 'password' && (
            <label className="block text-sm">
              新密码
              <input
                name="newPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                className="mt-1 block w-full rounded-lg border border-border px-3 py-2"
              />
            </label>
          )}
          <div className="flex justify-end gap-3">
            <button type="button" disabled={accountBusy} onClick={() => setAccountAction(null)}>
              取消
            </button>
            <button
              type="submit"
              disabled={accountBusy}
              className="rounded-lg bg-primary px-4 py-2 text-sm text-white"
            >
              {accountBusy ? '处理中…' : accountAction === 'delete' ? '永久删除账号' : '保存新密码'}
            </button>
          </div>
        </form>
      )}
      {accountError && (
        <p role="alert" className="mx-auto max-w-md px-5 py-2 text-sm text-error">
          {accountError}
        </p>
      )}
    </header>
  )
}
