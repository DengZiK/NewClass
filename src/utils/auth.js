import { apiLogin } from './api'

const SESSION_KEY = 'class_current_user'

export async function login(username, password) {
  try {
    const result = await apiLogin(username, password)
    if (result?.user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(result.user))
      return { success: true, user: result.user }
    }
    return { success: false, error: '登录失败' }
  } catch (error) {
    return { success: false, error: error.message || '登录失败' }
  }
}

export function logout() {
  localStorage.removeItem(SESSION_KEY)
}

export function getCurrentUser() {
  try {
    const data = localStorage.getItem(SESSION_KEY)
    return data ? JSON.parse(data) : null
  } catch {
    return null
  }
}

export function isAdmin() {
  const user = getCurrentUser()
  return user?.role === 'admin'
}
