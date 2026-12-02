import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider, useAuth } from './context/AuthContext'
import { OrgProvider } from './context/OrgContext'
import { LocaleProvider } from './context/LocaleContext'
import { ProtectedRoute, RequireOrg, RequireNoOrg } from './routes/ProtectedRoute'
import { AppLayout } from './components/layout/AppLayout'
import { FullPageSpinner } from './components/ui/FullPageSpinner'

import Login from './pages/auth/Login'
import Signup from './pages/auth/Signup'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'
import Onboarding from './pages/onboarding/Onboarding'
import Dashboard from './pages/Dashboard'
import Students from './pages/Students'
import StudentProfile from './pages/StudentProfile'
import Groups from './pages/Groups'
import GroupProfile from './pages/GroupProfile'
import Payments from './pages/Payments'
import Attendance from './pages/Attendance'
import Reports from './pages/Reports'
import Reminders from './pages/Reminders'
import Settings from './pages/Settings'
import Pricing from './pages/Pricing'
import NotFound from './pages/NotFound'

function RootRedirect() {
  const { user, loading } = useAuth()
  if (loading) return <FullPageSpinner />
  return <Navigate to={user ? '/app' : '/login'} replace />
}

export default function App() {
  return (
    <LocaleProvider>
      <BrowserRouter>
        <AuthProvider>
          <OrgProvider>
            <Toaster position="top-right" richColors closeButton />
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<RequireNoOrg />}>
                  <Route path="/onboarding" element={<Onboarding />} />
                </Route>

                <Route element={<RequireOrg />}>
                  <Route path="/app" element={<AppLayout />}>
                    <Route index element={<Dashboard />} />
                    <Route path="students" element={<Students />} />
                    <Route path="students/:studentId" element={<StudentProfile />} />
                    <Route path="groups" element={<Groups />} />
                    <Route path="groups/:groupId" element={<GroupProfile />} />
                    <Route path="payments" element={<Payments />} />
                    <Route path="attendance" element={<Attendance />} />
                    <Route path="reports" element={<Reports />} />
                    <Route path="reminders" element={<Reminders />} />
                    <Route path="settings" element={<Settings />} />
                    <Route path="pricing" element={<Pricing />} />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </OrgProvider>
        </AuthProvider>
      </BrowserRouter>
    </LocaleProvider>
  )
}
