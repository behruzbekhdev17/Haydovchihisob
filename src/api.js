import axios from 'axios'

export const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
export const BOT_URL = import.meta.env.VITE_BOT_URL || 'https://t.me/'

export const getToken = () => localStorage.getItem('hh_token')
export const setToken = (t) => {
  if (t) localStorage.setItem('hh_token', t)
  else localStorage.removeItem('hh_token')
}

export const api = axios.create({ baseURL: `${BASE_URL}/api` })

// Har so'rovga token qo'shiladi
api.interceptors.request.use((cfg) => {
  const t = getToken()
  if (t) cfg.headers.Authorization = `Token ${t}`
  return cfg
})

// Token eskirgan yoki noto'g'ri bo'lsa, login sahifasiga qaytariladi
api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      setToken(null)
      window.dispatchEvent(new Event('hh:unauthorized'))
    }
    return Promise.reject(err)
  },
)

// Backend xatosini o'qiladigan matnga aylantiradi
export const errText = (e, fallback = 'Xatolik yuz berdi') => {
  if (!e.response) return "Server bilan aloqa yo'q"
  const d = e.response.data
  if (!d || typeof d !== 'object') return fallback
  const v = d.detail ?? Object.values(d)[0]
  return Array.isArray(v) ? String(v[0]) : typeof v === 'string' ? v : fallback
}
