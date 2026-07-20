import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Students from './pages/Students'
import Activities from './pages/Activities'
import Honors from './pages/Honors'
import Login from './pages/Login'
import './App.css'

function ProtectedLayout() {
  const { user, isAdmin } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/students" element={isAdmin ? <Students /> : <Navigate to="/dashboard" replace />} />
          <Route path="/activities" element={<Activities />} />
          <Route path="/honors" element={<Honors />} />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/*" element={<ProtectedLayout />} />
      </Routes>
    </AuthProvider>
  )
}
