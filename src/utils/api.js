const SESSION_KEY = 'class_current_user'

export function getCurrentUser() {
  try {
    const data = localStorage.getItem(SESSION_KEY)
    return data ? JSON.parse(data) : null
  } catch {
    return null
  }
}

export function setCurrentUser(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user))
}

export function clearCurrentUser() {
  localStorage.removeItem(SESSION_KEY)
}

async function request(path, options = {}) {
  const currentUser = getCurrentUser()
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }
  if (currentUser?.username) {
    headers['x-username'] = currentUser.username
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  })

  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }

  if (!res.ok) {
    const error = data?.error || res.statusText || '请求失败'
    throw new Error(error)
  }

  return data
}

export async function apiLogin(username, password) {
  return request('/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
}

export async function apiFetchStudents() {
  return request('/students')
}

export async function apiCreateStudent(student) {
  return request('/students', {
    method: 'POST',
    body: JSON.stringify(student),
  })
}

export async function apiUpdateStudent(id, student) {
  return request(`/students/${id}`, {
    method: 'PUT',
    body: JSON.stringify(student),
  })
}

export async function apiDeleteStudent(id) {
  return request(`/students/${id}`, {
    method: 'DELETE',
  })
}

export async function apiDeleteAllStudents() {
  return request('/students', { method: 'DELETE' })
}

export async function apiFetchActivities() {
  return request('/activities')
}

export async function apiCreateActivity(activity) {
  return request('/activities', {
    method: 'POST',
    body: JSON.stringify(activity),
  })
}

export async function apiUpdateActivity(id, activity) {
  return request(`/activities/${id}`, {
    method: 'PUT',
    body: JSON.stringify(activity),
  })
}

export async function apiDeleteActivity(id) {
  return request(`/activities/${id}`, {
    method: 'DELETE',
  })
}

export async function apiDeleteAllActivities() {
  return request('/activities', { method: 'DELETE' })
}

export async function apiFetchCustomActivityTypes() {
  return request('/custom-activity-types')
}

export async function apiCreateCustomActivityType(name) {
  return request('/custom-activity-types', {
    method: 'POST',
    body: JSON.stringify({ name }),
  })
}

export async function apiDeleteCustomActivityType(name) {
  return request(`/custom-activity-types/${encodeURIComponent(name)}`, {
    method: 'DELETE',
  })
}

export async function apiFetchHonors() {
  return request('/honors')
}

export async function apiCreateHonor(honor) {
  return request('/honors', {
    method: 'POST',
    body: JSON.stringify(honor),
  })
}

export async function apiUpdateHonor(id, honor) {
  return request(`/honors/${id}`, {
    method: 'PUT',
    body: JSON.stringify(honor),
  })
}

export async function apiDeleteHonor(id) {
  return request(`/honors/${id}`, {
    method: 'DELETE',
  })
}

export async function apiDeleteAllHonors() {
  return request('/honors', { method: 'DELETE' })
}

export async function apiFetchHonorsByStudent(studentId) {
  return request(`/honors-by-student/${encodeURIComponent(studentId)}`)
}

export async function apiFetchStudentsByQuery(query) {
  return request(`/students?search=${encodeURIComponent(query)}`)
}
