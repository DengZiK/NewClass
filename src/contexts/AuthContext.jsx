import { createContext, useContext, useState, useEffect } from 'react'
import { login as authLogin, logout as authLogout, getCurrentUser } from '../utils/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const current = getCurrentUser()
    setUser(current)
    setLoading(false)
  }, [])

  const login = async (username, password) => {
    const result = await authLogin(username, password)
    if (result.success) {
      setUser(result.user)
    }
    return result
  }

  const logout = () => {
    authLogout()
    setUser(null)
  }

  const isAdmin = user?.role === 'admin'

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: 18, color: '#64748b' }}>
        加载中...
      </div>
    )
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, isAdmin }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
