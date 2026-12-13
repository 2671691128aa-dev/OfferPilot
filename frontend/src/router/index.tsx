/* eslint-disable react-refresh/only-export-components -- This module exports a router configuration. */
import { lazy, Suspense } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import AppLayout from '../components/AppLayout'
import ProtectedRoute from '../components/ProtectedRoute'

const routeLoading = (
  <p role="status" className="py-24 text-center text-ink-muted">
    正在加载页面…
  </p>
)

// ─── 路由懒加载（代码分割） ───
// 每个页面独立打包，首次访问时才加载，减少首屏 JS bundle 体积

const Login = lazy(() => import('../pages/Login'))
const Home = lazy(() => import('../pages/Home'))
const CreateResume = lazy(() => import('../pages/CreateResume'))
const Resume = lazy(() => import('../pages/Resume'))
const Optimize = lazy(() => import('../pages/Optimize'))
const Analyze = lazy(() => import('../pages/Analyze'))
const Interview = lazy(() => import('../pages/Interview'))
const Export = lazy(() => import('../pages/Export'))

/**
 * 路由配置
 *
 * 首页和登录页公开访问，个人工作区通过 ProtectedRoute 守卫。
 */
const router = createBrowserRouter([
  {
    path: '/login',
    element: (
      <Suspense fallback={routeLoading}>
        <Login />
      </Suspense>
    ),
  },
  {
    path: '/',
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: (
          <Suspense fallback={routeLoading}>
            <Home />
          </Suspense>
        ),
      },
      {
        path: 'create',
        element: (
          <ProtectedRoute>
            <Suspense fallback={routeLoading}>
              <CreateResume />
            </Suspense>
          </ProtectedRoute>
        ),
      },
      {
        path: 'resume',
        element: (
          <ProtectedRoute>
            <Suspense fallback={routeLoading}>
              <Resume />
            </Suspense>
          </ProtectedRoute>
        ),
      },
      {
        path: 'optimize',
        element: (
          <ProtectedRoute>
            <Suspense fallback={routeLoading}>
              <Optimize />
            </Suspense>
          </ProtectedRoute>
        ),
      },
      {
        path: 'analyze',
        element: (
          <ProtectedRoute>
            <Suspense fallback={routeLoading}>
              <Analyze />
            </Suspense>
          </ProtectedRoute>
        ),
      },
      {
        path: 'interview',
        element: (
          <ProtectedRoute>
            <Suspense fallback={routeLoading}>
              <Interview />
            </Suspense>
          </ProtectedRoute>
        ),
      },
      {
        path: 'export',
        element: (
          <ProtectedRoute>
            <Suspense fallback={routeLoading}>
              <Export />
            </Suspense>
          </ProtectedRoute>
        ),
      },
    ],
  },
])

export default router
