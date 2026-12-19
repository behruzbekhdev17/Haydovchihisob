// Admin panel uchun alohida API (haydovchi tokeni bilan aralashmaydi)
const RAW = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const BASE = RAW.replace(/\/+$/, '').replace(/\/api$/, '') + '/api/admin'
const KEY = 'admin_token'

export const getAdminToken = () => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export const setAdminToken = (token) => {
  try {
    if (token) localStorage.setItem(KEY, token)
    else localStorage.removeItem(KEY)
  } catch {
    /* brauzer saqlashga ruxsat bermasa */
  }
}

export async function adminApi(path, { method = 'GET', body, params } = {}) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  const token = getAdminToken()
  if (token) headers.Authorization = `Token ${token}`

  let url = BASE + path
  if (params) {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) qs.set(k, v)
    })
    const s = qs.toString()
    if (s) url += (url.includes('?') ? '&' : '?') + s
  }

  let res
  try {
    res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined })
  } catch {
    const err = new Error("Server bilan aloqa yo'q")
    err.status = 0
    throw err
  }

  let data = null
  if (res.status !== 204) {
    try {
      data = await res.json()
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    if (token && (res.status === 401 || res.status === 403)) {
      setAdminToken(null)
      window.dispatchEvent(new Event('hh:admin-unauthorized'))
    }
    const err = new Error(data?.detail || `Xato ${res.status}`)
    err.status = res.status
    throw err
  }
  return data
}
