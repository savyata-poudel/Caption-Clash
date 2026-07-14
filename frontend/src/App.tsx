import { useEffect } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '@/lib/queryClient'
import { useThemeStore } from '@/store/themeStore'
import { useMainSocket } from '@/hooks/useSocket'
import { AppShell } from '@/components/layout/AppShell'
import { Toaster } from '@/components/ui/Toaster'
import { ProtectedRoute } from '@/routes/ProtectedRoute'
import { PublicOnlyRoute } from '@/routes/PublicOnlyRoute'

import Landing from '@/pages/Landing'
import Login from '@/pages/auth/Login'
import Register from '@/pages/auth/Register'
import ForgotPassword from '@/pages/auth/ForgotPassword'
import ResetPassword from '@/pages/auth/ResetPassword'
import ProfileSetup from '@/pages/ProfileSetup'
import Dashboard from '@/pages/Dashboard'
import Spin from '@/pages/Spin'
import CaptionGame from '@/pages/Caption'
import JoinRoom from '@/pages/rooms/JoinRoom'
import RoomPage from '@/pages/rooms/Room'
import Leaderboard from '@/pages/Leaderboard'
import Achievements from '@/pages/Achievements'
import Profile from '@/pages/Profile'
import Search from '@/pages/Search'
import Notifications from '@/pages/Notifications'
import Admin from '@/pages/admin/Admin'
import NotFound from '@/pages/NotFound'

function SocketBootstrap() {
  useMainSocket()
  return null
}

function ThemeSync() {
  const theme = useThemeStore((s) => s.theme)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])
  return null
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ThemeSync />
        <SocketBootstrap />
        <Routes>
          <Route path="/" element={<Landing />} />

          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/profile-setup" element={<ProfileSetup />} />
            <Route element={<AppShell />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/spin" element={<Spin />} />
              <Route path="/caption" element={<CaptionGame />} />
              <Route path="/rooms/join" element={<JoinRoom />} />
              <Route path="/rooms/:code" element={<RoomPage />} />
              <Route path="/leaderboard" element={<Leaderboard />} />
              <Route path="/achievements" element={<Achievements />} />
              <Route path="/profile/:username" element={<Profile />} />
              <Route path="/search" element={<Search />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/admin" element={<Admin />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
        <Toaster />
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
