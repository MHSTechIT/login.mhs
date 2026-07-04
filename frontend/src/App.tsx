import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import LauncherLayout from './components/LauncherLayout'
import ProtectedRoute from './auth/ProtectedRoute'
import RoleRoute from './auth/RoleRoute'
import Login from './pages/Login'
import MfaVerify from './pages/MfaVerify'
import ForgotAuthenticator from './pages/ForgotAuthenticator'
import Home from './pages/Home'
import AppPlaceholder from './pages/AppPlaceholder'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/app/home" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/mfa" element={<MfaVerify />} />
      <Route path="/forgot-authenticator" element={<ForgotAuthenticator />} />

      {/* Launcher requires a portal session */}
      <Route path="/app" element={<ProtectedRoute><Outlet /></ProtectedRoute>}>
        <Route index element={<Navigate to="/app/home" replace />} />
        <Route element={<LauncherLayout />}>
          <Route path="home" element={<Home />} />
          {/* In-portal placeholder apps (HRMS opens as a separate app via SSO) */}
          <Route path="pms" element={<RoleRoute card="PMS"><AppPlaceholder cardKey="PMS" /></RoleRoute>} />
          <Route path="eams" element={<RoleRoute card="EAMS"><AppPlaceholder cardKey="EAMS" /></RoleRoute>} />
          <Route path="esign" element={<RoleRoute card="eSign"><AppPlaceholder cardKey="eSign" /></RoleRoute>} />
          <Route path="rms" element={<RoleRoute card="RMS"><AppPlaceholder cardKey="RMS" /></RoleRoute>} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
