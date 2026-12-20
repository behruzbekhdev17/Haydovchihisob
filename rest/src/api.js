// VITE_API_URL ni "http://localhost:8000" yoki "http://localhost:8000/api" deb yozsangiz ham ishlaydi
const RAW = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const BASE = RAW.replace(/\/+$/, '').replace(/\/api$/, '') + '/api'
const KEY = 'token'

export function getToken() {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(KEY, token)
    else localStorage.removeItem(KEY)
  } catch {
    /* brauzer saqlashga ruxsat bermasa */
  }
}

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {}
  const isForm = body instanceof FormData

  if (body && !isForm) headers['Content-Type'] = 'application/json'

  const token = getToken()
  if (auth && token) headers.Authorization = `Token ${token}`

  let res
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    })
  } catch {
    // server o'chiq yoki internet yo'q
    const err = new Error("Server bilan aloqa yo'q")
    err.status = 0
    err.offline = true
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
    // Token eskirgan/o'chirilgan bo'lsa — login sahifasiga qaytamiz
    if (auth && token && (res.status === 401 || res.status === 403)) {
      setToken(null)
      window.dispatchEvent(new Event('hh:unauthorized'))
    }
    const first = data && typeof data === 'object' ? Object.values(data).flat()[0] : null
    const err = new Error(data?.detail || first || `Xato ${res.status}`)
    err.status = res.status
    err.data = data
    throw err
  }

  return data
}

api.get = (path) => api(path)
api.post = (path, body, opts = {}) => api(path, { method: 'POST', body, ...opts })
api.del = (path, body) => api(path, { method: 'DELETE', body })
api.patch = (path, body, opts = {}) => api(path, { method: 'PATCH', body, ...opts })

// Bot havolasi: faqat username bo'lishi kerak (TOKEN EMAS!).
// Railway frontend Variables ga VITE_BOT_USERNAME=sizning_bot_username deb yozing
// yoki pastdagi 'BOT_USERNAME' ni o'zgartiring (@ belgisiz).
const BOT_USERNAME = import.meta.env.VITE_BOT_USERNAME || 'haydovchihisob_bot'
export const BOT_URL = `https://t.me/${BOT_USERNAME}`

export function errText(e) {
  return (
    e?.data?.detail ||
    e?.data?.message ||
    e?.response?.data?.detail ||
    e?.response?.data?.message ||
    e?.message ||
    "Noma'lum xatolik"
  )
}