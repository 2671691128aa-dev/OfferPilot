import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { isAuthenticated } from '../services/auth'

interface ProtectedRouteProps {
  children: React.ReactNode
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const [authenticated, setAuthenticated] = useState(isAuthenticated)
  const location = useLocation()

  useEffect(() => {
    const handleUnauthorized = () => setAuthenticated(false)
    const handleAccountSwitch = (event: StorageEvent) => {
      if (event.key === 'offerpilot_auth_user') window.location.reload()
    }
    window.addEventListener('offerpilot:unauthorized', handleUnauthorized)
    window.addEventListener('storage', handleAccountSwitch)
    return () => {
      window.removeEventListener('offerpilot:unauthorized', handleUnauthorized)
      window.removeEventListener('storage', handleAccountSwitch)
    }
  }, [])

  if (!authenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return <>{children}</>
}
