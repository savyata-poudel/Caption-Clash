import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { authApi } from '@/services/authApi'
import { toast } from '@/store/uiStore'
import { disconnectMainSocket, disconnectRoomSocket } from '@/lib/socket'

export function useAuth() {
  const { user, accessToken, isAuthenticated, setAuth, logout: clearAuth } = useAuthStore()
  const navigate = useNavigate()

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // ignore network errors on logout
    }
    disconnectMainSocket()
    disconnectRoomSocket()
    clearAuth()
    toast({ title: 'Signed out', variant: 'info' })
    navigate('/login')
  }, [clearAuth, navigate])

  return { user, accessToken, isAuthenticated, setAuth, logout }
}
