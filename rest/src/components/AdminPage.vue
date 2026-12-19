<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted, h, defineComponent } from 'vue'
import { adminApi, getAdminToken, setAdminToken } from '../adminApi.js'

/* ---------- ikonkalar (faqat SVG) ---------- */
const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
  store: '<path d="M3 9l1-5h16l1 5"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  up: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
  down: '<path d="m22 17-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  file: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  chevL: '<path d="m15 18-6-6 6-6"/>',
  chevR: '<path d="m9 18 6-6-6-6"/>',
}
const Ic = defineComponent({
  props: { n: String },
  setup(p) {
    return () =>
      h('svg', {
        class: 'ic', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        innerHTML: ICONS[p.n] || '',
      })
  },
})

/* ---------- yordamchi funksiyalar ---------- */
const money = (n) => Number(n || 0).toLocaleString('ru-RU').replace(/\s/g, ' ')
const fdate = (v) => {
  if (!v) return ''
  if (v.length === 10) return `${v.slice(8, 10)}.${v.slice(5, 7)}.${v.slice(0, 4)}`
  return new Date(v).toLocaleDateString('ru-RU')
}
const initial = (s) => (s || '?').slice(0, 1).toUpperCase()
const todayText = new Date().toLocaleDateString('ru-RU')

/* ---------- kirish ---------- */
const state = ref('loading') // loading | guest | authed | offline
const me = ref('')
const form = reactive({ username: '', password: '' })
const loginError = ref('')
const loginBusy = ref(false)

const check = async () => {
  if (!getAdminToken()) {
    state.value = 'guest'
    return
  }
  state.value = 'loading'
  try {
    const d = await adminApi('/me/')
    me.value = d.username
    state.value = 'authed'
    openSection(section.value)
  } catch (e) {
    state.value = e.status === 401 || e.status === 403 ? 'guest' : 'offline'
  }
}

const login = async () => {
  loginError.value = ''
  if (!form.username.trim() || !form.password) {
    loginError.value = 'Username va parolni kiriting'
    return
  }
  loginBusy.value = true
  try {
    const d = await adminApi('/login/', { method: 'POST', body: { username: form.username.trim(), password: form.password } })
    setAdminToken(d.token)
    form.password = ''
    await check()
  } catch (e) {
    loginError.value = e.message
  } finally {
    loginBusy.value = false
  }
}

const logout = () => {
  setAdminToken(null)
  state.value = 'guest'
}
const onUnauth = () => (state.value = 'guest')

/* ---------- navigatsiya ---------- */
const NAV = [
  { key: 'dashboard', label: 'Boshqaruv paneli', icon: 'dashboard' },
  { key: 'drivers', label: 'Haydovchilar', icon: 'users' },
  { key: 'records', label: 'Yozuvlar', icon: 'receipt' },
  { key: 'cars', label: 'Mashinalar', icon: 'car' },
  { key: 'listings', label: 'Mashina bozori', icon: 'store' },
  { key: 'parts', label: 'Texnik xizmat', icon: 'wrench' },
]
const section = ref('dashboard')
const menuOpen = ref(false)
const title = computed(() => NAV.find((n) => n.key === section.value)?.label || '')

/* ---------- bildirishnoma va tasdiqlash ---------- */
const toast = reactive({ text: '', bad: false, on: false })
let toastTimer
const notify = (text, bad = false) => {
  toast.text = text
  toast.bad = bad
  toast.on = true
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.on = false), 2600)
}
const confirmBox = reactive({ on: false, title: '', text: '', button: '', danger: false, run: null, busy: false })
const ask = (opts, run) => Object.assign(confirmBox, { on: true, busy: false, danger: false, button: 'Tasdiqlash', ...opts, run })
const confirmYes = async () => {
  confirmBox.busy = true
  try {
    await confirmBox.run()
    confirmBox.on = false
  } catch (e) {
    notify(e.message, true)
    confirmBox.on = false
  }
}

/* ---------- bosh sahifa ---------- */
const dash = ref(null)
const dashError = ref('')
const loadDashboard = async () => {
  dashError.value = ''
  try {
    dash.value = await adminApi('/dashboard/')
  } catch (e) {
    if (e.status !== 401 && e.status !== 403) dashError.value = e.message
  }
}
const bars = computed(() => {
  const c = dash.value?.chart || []
  const max = Math.max(1, ...c.map((x) => Math.max(x.income, x.expense)))
  return c.map((x) => ({ ...x, ih: Math.max((x.income / max) * 100, 3), eh: Math.max((x.expense / max) * 100, 3) }))
})
const brk = computed(() => {
  const b = dash.value?.breakdown || []
  const max = Math.max(1, ...b.map((x) => x.total))
  return b.map((x) => ({ ...x, w: Math.max((x.total / max) * 100, 4) }))
})

/* ---------- jadvallar ---------- */
const TYPES = [
  ['taksi', 'Taksi'], ['benzin', 'Benzin'], ['gaz', 'Gaz'], ['moy', 'Moy'], ['wash', 'Mashina yuvish'],
  ['repair', "Ta'mirlash"], ['food', 'Ovqat'], ['parking', 'Parkovka'], ['toll', "To'lovli yo'l"], ['parts', 'Ehtiyot qismlar'],
]
const active = (v) => ({ text: v ? 'Faol' : 'Nofaol', tone: v ? 'ok' : 'bad' })

const SECTIONS = {
  drivers: {
    url: '/drivers/', search: 'Username yoki telefon',
    cols: [
      { label: 'Haydovchi', kind: 'user', v: (r) => r.username },
      { label: 'Telefon', v: (r) => r.phone },
      { label: 'Mashinalar', v: (r) => r.cars_count },
      { label: 'Yozuvlar', v: (r) => r.records_count },
      { label: 'Holati', kind: 'badge', v: (r) => ({ text: r.is_active ? 'Faol' : 'Bloklangan', tone: r.is_active ? 'ok' : 'bad' }) },
      { label: "Qo'shilgan", v: (r) => fdate(r.created_at) },
    ],
  },
  records: {
    url: '/records/', search: 'Haydovchi username', filters: true,
    cols: [
      { label: 'Turi', kind: 'badge', v: (r) => ({ text: r.type_label, tone: r.is_income ? 'ok' : 'warn' }) },
      { label: 'Haydovchi', v: (r) => r.driver },
      { label: 'Mashina', v: (r) => r.car || '-' },
      { label: 'Summa', kind: 'money', v: (r) => ({ text: (r.is_income ? '+' : '-') + money(r.amount), tone: r.is_income ? 'plus' : 'minus' }) },
      { label: 'Sana', v: (r) => fdate(r.date) },
    ],
  },
  cars: {
    url: '/cars/', search: 'Mashina yoki haydovchi',
    cols: [
      { label: 'Mashina', kind: 'user', v: (r) => r.name + (r.year ? ` (${r.year})` : '') },
      { label: 'Haydovchi', v: (r) => r.driver },
      { label: 'Probeg', v: (r) => money(r.current_km) + ' km' },
      { label: 'Yozuvlar', v: (r) => r.records_count },
      { label: 'Faol', kind: 'badge', v: (r) => active(r.is_active) },
      { label: "Qo'shilgan", v: (r) => fdate(r.created_at) },
    ],
  },
  listings: {
    url: '/listings/', search: "E'lon, raqam yoki haydovchi",
    cols: [
      { label: "E'lon", kind: 'user', v: (r) => r.name },
      { label: 'Raqam', v: (r) => r.plate },
      { label: 'Probeg', v: (r) => money(r.km) + ' km' },
      { label: 'Narx', kind: 'money', v: (r) => ({ text: money(r.price), tone: 'plain' }) },
      { label: 'Haydovchi', v: (r) => r.driver },
      { label: 'Telefon', v: (r) => r.phone || '-' },
      { label: 'Holati', kind: 'badge', v: (r) => ({ text: r.is_active ? "E'londa" : 'Yashirin', tone: r.is_active ? 'ok' : 'bad' }) },
    ],
  },
  parts: {
    url: '/parts/', search: 'Qism nomi',
    cols: [
      { label: 'Nomi', kind: 'user', v: (r) => r.name },
      { label: 'Kategoriya', v: (r) => r.category },
      { label: 'Interval (km)', v: (r) => (r.interval_km ? money(r.interval_km) : '-') },
      { label: 'Interval (oy)', v: (r) => r.interval_months || '-' },
      { label: 'Holati', kind: 'badge', v: (r) => active(r.is_active) },
    ],
  },
}
const cfg = computed(() => SECTIONS[section.value])

const rows = ref([])
const page = ref(1)
const pages = ref(1)
const count = ref(0)
const q = ref('')
const flt = reactive({ type: '', date_from: '', date_to: '' })
const tLoading = ref(false)
const tError = ref('')
let reqId = 0

const load = async () => {
  if (!cfg.value) return
  const id = ++reqId
  tLoading.value = true
  tError.value = ''
  try {
    const params = { q: q.value, page: page.value }
    if (cfg.value.filters) Object.assign(params, flt)
    const d = await adminApi(cfg.value.url, { params })
    if (id !== reqId) return
    rows.value = d.results
    pages.value = d.pages
    count.value = d.count
    page.value = d.page
  } catch (e) {
    if (id === reqId && e.status !== 401 && e.status !== 403) tError.value = e.message
  } finally {
    if (id === reqId) tLoading.value = false
  }
}

const openSection = (key) => {
  section.value = key
  menuOpen.value = false
  q.value = ''
  page.value = 1
  Object.assign(flt, { type: '', date_from: '', date_to: '' })
  rows.value = []
  if (key === 'dashboard') loadDashboard()
  else load()
}
const reload = () => (section.value === 'dashboard' ? loadDashboard() : load())
const go = (p) => {
  if (p < 1 || p > pages.value) return
  page.value = p
  load()
}

let searchTimer
watch(q, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    page.value = 1
    load()
  }, 300)
})
watch(flt, () => {
  page.value = 1
  load()
})

/* ---------- qator amallari ---------- */
const actionsFor = (r) => {
  const s = section.value
  if (s === 'drivers') {
    return [
      { icon: 'eye', title: "Ko'rish", run: () => openDriver(r.id) },
      { icon: r.is_active ? 'ban' : 'check', title: r.is_active ? 'Bloklash' : 'Faollashtirish', danger: r.is_active, run: () => toggleDriver(r) },
    ]
  }
  if (s === 'records') return [{ icon: 'trash', title: "O'chirish", danger: true, run: () => deleteRecord(r) }]
  if (s === 'listings') {
    return [
      { icon: r.is_active ? 'ban' : 'check', title: r.is_active ? 'Yashirish' : "E'londa ko'rsatish", run: () => toggleListing(r) },
      { icon: 'trash', title: "O'chirish", danger: true, run: () => deleteListing(r) },
    ]
  }
  if (s === 'parts') return [{ icon: 'edit', title: "O'zgartirish", run: () => openPart(r) }]
  return []
}

const toggleDriver = (r) =>
  ask(
    {
      title: r.is_active ? 'Haydovchini bloklash' : 'Haydovchini faollashtirish',
      text: r.is_active
        ? `${r.username} saytga va botga kira olmaydi. Ma'lumotlari o'chmaydi.`
        : `${r.username} yana saytga kira oladi.`,
      button: r.is_active ? 'Bloklash' : 'Faollashtirish',
      danger: r.is_active,
    },
    async () => {
      const d = await adminApi(`/drivers/${r.id}/`, { method: 'PATCH', body: { is_active: !r.is_active } })
      r.is_active = d.is_active
      if (detail.data && detail.data.id === r.id) detail.data = d
      notify(d.is_active ? 'Faollashtirildi' : 'Bloklandi')
      if (section.value === 'drivers') load()
    },
  )

const deleteRecord = (r) =>
  ask(
    { title: "Yozuvni o'chirish", text: `${r.driver}: ${r.type_label}, ${money(r.amount)} so'm. Qaytarib bo'lmaydi.`, button: "O'chirish", danger: true },
    async () => {
      await adminApi(`/records/${r.id}/`, { method: 'DELETE' })
      notify("Yozuv o'chirildi")
      load()
    },
  )

const toggleListing = async (r) => {
  try {
    const d = await adminApi(`/listings/${r.id}/`, { method: 'PATCH', body: { is_active: !r.is_active } })
    r.is_active = d.is_active
    notify(d.is_active ? "E'lon qayta ko'rsatildi" : "E'lon yashirildi")
  } catch (e) {
    notify(e.message, true)
  }
}
const deleteListing = (r) =>
  ask(
    { title: "E'lonni o'chirish", text: `${r.name} (${r.plate}) butunlay o'chadi.`, button: "O'chirish", danger: true },
    async () => {
      await adminApi(`/listings/${r.id}/`, { method: 'DELETE' })
      notify("E'lon o'chirildi")
      load()
    },
  )

/* haydovchi tafsiloti */
const detail = reactive({ on: false, loading: false, data: null })
const openDriver = async (id) => {
  Object.assign(detail, { on: true, loading: true, data: null })
  try {
    detail.data = await adminApi(`/drivers/${id}/`)
  } catch (e) {
    detail.on = false
    notify(e.message, true)
  } finally {
    detail.loading = false
  }
}

/* qism intervalini o'zgartirish */
const part = reactive({ on: false, row: null, interval_km: '', interval_months: '', is_active: true, busy: false })
const openPart = (r) =>
  Object.assign(part, { on: true, row: r, interval_km: r.interval_km ?? '', interval_months: r.interval_months ?? '', is_active: r.is_active, busy: false })
const savePart = async () => {
  part.busy = true
  try {
    const d = await adminApi(`/parts/${part.row.id}/`, {
      method: 'PATCH',
      body: { interval_km: part.interval_km, interval_months: part.interval_months, is_active: part.is_active },
    })
    Object.assign(part.row, d)
    part.on = false
    notify('Saqlandi')
  } catch (e) {
    notify(e.message, true)
  } finally {
    part.busy = false
  }
}

onMounted(() => {
  window.addEventListener('hh:admin-unauthorized', onUnauth)
  check()
})
onUnmounted(() => {
  window.removeEventListener('hh:admin-unauthorized', onUnauth)
  clearTimeout(searchTimer)
  clearTimeout(toastTimer)
})
</script>

<template>
  <div class="adm">
    <!-- yuklanmoqda -->
    <div v-if="state === 'loading'" class="center"><div class="spin"></div></div>

    <!-- server yo'q -->
    <div v-else-if="state === 'offline'" class="center col">
      <p class="muted">Server bilan aloqa yo'q. Backend ishlayotganini tekshiring.</p>
      <button class="btn primary" @click="check">Qayta urinish</button>
    </div>

    <!-- kirish -->
    <div v-else-if="state === 'guest'" class="center">
      <form class="login" @submit.prevent="login">
        <div class="logo big"><Ic n="car" /></div>
        <h1>Admin panel</h1>
        <p class="muted">HaydovchiHisob boshqaruvi</p>
        <label>
          <span>Username</span>
          <input v-model="form.username" autocomplete="username" autofocus />
        </label>
        <label>
          <span>Parol</span>
          <input v-model="form.password" type="password" autocomplete="current-password" />
        </label>
        <p v-if="loginError" class="err">{{ loginError }}</p>
        <button class="btn primary wide" :disabled="loginBusy">
          <Ic n="lock" /> {{ loginBusy ? 'Kirilmoqda...' : 'Kirish' }}
        </button>
      </form>
    </div>

    <!-- panel -->
    <div v-else class="shell">
      <div v-if="menuOpen" class="backdrop" @click="menuOpen = false"></div>

      <aside :class="['side', { open: menuOpen }]">
        <div class="brand">
          <div class="logo"><Ic n="car" /></div>
          <div>
            <b>HaydovchiHisob</b>
            <small>Admin panel</small>
          </div>
        </div>
        <nav>
          <button v-for="n in NAV" :key="n.key" :class="['nav', { on: section === n.key }]" @click="openSection(n.key)">
            <Ic :n="n.icon" /> {{ n.label }}
          </button>
        </nav>
        <button class="nav out" @click="logout"><Ic n="logout" /> Chiqish</button>
      </aside>

      <main class="main">
        <header class="top">
          <button class="icon-btn burger" @click="menuOpen = true"><Ic n="menu" /></button>
          <h2>{{ title }}</h2>
          <div class="grow"></div>
          <button class="icon-btn" title="Yangilash" @click="reload"><Ic n="refresh" /></button>
          <div class="me"><span class="av">{{ initial(me) }}</span><span class="me-name">{{ me }}</span></div>
        </header>

        <!-- ===== Boshqaruv paneli ===== -->
        <section v-if="section === 'dashboard'" class="page">
          <p v-if="dashError" class="err">{{ dashError }}</p>
          <div v-if="!dash && !dashError" class="center small"><div class="spin"></div></div>

          <template v-if="dash">
            <div class="hero">
              <div class="hero-top">
                <div>
                  <h3>Salom, {{ me }}</h3>
                  <p>Bugungi hisobot</p>
                </div>
                <span class="date">{{ todayText }}</span>
              </div>
              <div class="pills">
                <div class="pill"><span><Ic n="up" /> Bugungi daromad</span><b>{{ money(dash.today.income) }}</b><em>so'm</em></div>
                <div class="pill"><span><Ic n="down" /> Bugungi xarajat</span><b>{{ money(dash.today.expense) }}</b><em>so'm</em></div>
                <div class="pill"><span><Ic n="wallet" /> Bugungi sof foyda</span><b>{{ money(dash.today.profit) }}</b><em>so'm</em></div>
                <div class="pill"><span><Ic n="calendar" /> Shu oy sof foyda</span><b>{{ money(dash.month.profit) }}</b><em>daromad {{ money(dash.month.income) }} / xarajat {{ money(dash.month.expense) }}</em></div>
              </div>
            </div>

            <div class="stats">
              <div class="stat"><div class="ico"><Ic n="users" /></div><div><b>{{ dash.stats.drivers }}</b><span>Haydovchilar</span><small>Bugun +{{ dash.stats.drivers_today }}</small></div></div>
              <div class="stat"><div class="ico"><Ic n="car" /></div><div><b>{{ dash.stats.cars }}</b><span>Mashinalar</span><small>{{ dash.stats.cars_active }} tasi faol</small></div></div>
              <div class="stat"><div class="ico"><Ic n="route" /></div><div><b>{{ dash.stats.trips_today }}</b><span>Bugungi yo'llar</span><small>Jami {{ dash.stats.trips_total }} ta</small></div></div>
              <div class="stat"><div class="ico"><Ic n="store" /></div><div><b>{{ dash.stats.listings }}</b><span>Mashina bozori</span><small>Faol e'lonlar</small></div></div>
            </div>

            <div class="cols">
              <div class="box">
                <h4>Oxirgi 7 kun
                  <span class="legend"><i class="g"></i>Daromad <i class="y"></i>Xarajat</span>
                </h4>
                <div class="chart">
                  <div v-for="b in bars" :key="b.label" class="day" :title="`Daromad: ${money(b.income)} / Xarajat: ${money(b.expense)}`">
                    <div class="bb"><i class="g" :style="{ height: b.ih + '%' }"></i><i class="y" :style="{ height: b.eh + '%' }"></i></div>
                    <small>{{ b.label }}</small>
                  </div>
                </div>
              </div>
              <div class="box">
                <h4>Shu oy xarajatlari <small>turlar bo'yicha</small></h4>
                <div v-for="b in brk" :key="b.type" class="br">
                  <div class="br-top"><b>{{ b.name }}</b><span>{{ money(b.total) }} so'm</span></div>
                  <div class="track"><i :style="{ width: b.w + '%' }"></i></div>
                </div>
                <p v-if="!brk.length" class="muted">Bu oy hali xarajat yozilmagan</p>
              </div>
            </div>

            <div class="cols even">
              <div class="box">
                <h4>Oxirgi yozuvlar <button class="link" @click="openSection('records')">Hammasi</button></h4>
                <div v-for="r in dash.recent_records" :key="r.id" class="item">
                  <span class="av">{{ initial(r.driver) }}</span>
                  <div class="grow"><b>{{ r.type_label }}</b><small>{{ r.driver }}<template v-if="r.car"> · {{ r.car }}</template> · {{ fdate(r.date) }}</small></div>
                  <b :class="r.is_income ? 'plus' : 'minus'">{{ r.is_income ? '+' : '-' }}{{ money(r.amount) }}</b>
                </div>
                <p v-if="!dash.recent_records.length" class="muted">Hali yozuv yo'q</p>
              </div>
              <div class="stack">
                <div class="box">
                  <h4>Yangi haydovchilar <button class="link" @click="openSection('drivers')">Hammasi</button></h4>
                  <div v-for="d in dash.recent_drivers" :key="d.id" class="item">
                    <span class="av">{{ initial(d.username) }}</span>
                    <div class="grow"><b>{{ d.username }}</b><small>{{ d.phone }} · {{ fdate(d.created_at) }}</small></div>
                    <button class="icon-btn sm" title="Ko'rish" @click="openDriver(d.id)"><Ic n="eye" /></button>
                  </div>
                  <p v-if="!dash.recent_drivers.length" class="muted">Hali haydovchi yo'q</p>
                </div>
                <div class="box">
                  <h4>Hujjat muddatlari <small>14 kun ichida</small></h4>
                  <div v-for="(e, i) in dash.expiring" :key="i" class="item">
                    <span class="ico sm"><Ic n="file" /></span>
                    <div class="grow"><b>{{ e.title }}</b><small>{{ e.driver }} · {{ fdate(e.date) }}</small></div>
                    <span :class="['tag', e.days < 0 ? 'bad' : 'warn']">{{ e.days < 0 ? "Muddati o'tgan" : e.days + ' kun' }}</span>
                  </div>
                  <p v-if="!dash.expiring.length" class="muted">Muddati yaqin hujjat yo'q</p>
                </div>
              </div>
            </div>
          </template>
        </section>

        <!-- ===== Jadvallar ===== -->
        <section v-else class="page">
          <div class="toolbar">
            <div class="search">
              <Ic n="search" />
              <input v-model="q" :placeholder="cfg.search" />
            </div>
            <template v-if="cfg.filters">
              <select v-model="flt.type">
                <option value="">Barcha turlar</option>
                <option v-for="t in TYPES" :key="t[0]" :value="t[0]">{{ t[1] }}</option>
              </select>
              <input v-model="flt.date_from" type="date" />
              <input v-model="flt.date_to" type="date" />
            </template>
            <span class="count">{{ count }} ta</span>
          </div>

          <p v-if="tError" class="err">{{ tError }}</p>

          <div class="box table-box">
            <div class="scroll">
              <table>
                <thead>
                  <tr>
                    <th v-for="c in cfg.cols" :key="c.label">{{ c.label }}</th>
                    <th class="r"></th>
                  </tr>
                </thead>
                <tbody :class="{ dim: tLoading }">
                  <tr v-for="r in rows" :key="r.id">
                    <td v-for="c in cfg.cols" :key="c.label">
                      <span v-if="c.kind === 'user'" class="who"><span class="av">{{ initial(c.v(r)) }}</span><b>{{ c.v(r) }}</b></span>
                      <span v-else-if="c.kind === 'badge'" :class="['tag', c.v(r).tone]">{{ c.v(r).text }}</span>
                      <b v-else-if="c.kind === 'money'" :class="c.v(r).tone">{{ c.v(r).text }}</b>
                      <template v-else>{{ c.v(r) }}</template>
                    </td>
                    <td class="r">
                      <button
                        v-for="a in actionsFor(r)" :key="a.title"
                        :class="['icon-btn', 'sm', { danger: a.danger }]" :title="a.title" @click="a.run()"
                      ><Ic :n="a.icon" /></button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-if="!rows.length && !tLoading" class="empty">Hech narsa topilmadi</p>
            <div v-if="tLoading && !rows.length" class="center small"><div class="spin"></div></div>
          </div>

          <div v-if="pages > 1" class="pager">
            <button class="icon-btn" :disabled="page <= 1" @click="go(page - 1)"><Ic n="chevL" /></button>
            <span>{{ page }} / {{ pages }}</span>
            <button class="icon-btn" :disabled="page >= pages" @click="go(page + 1)"><Ic n="chevR" /></button>
          </div>
        </section>
      </main>

      <!-- tasdiqlash -->
      <div v-if="confirmBox.on" class="modal-bg" @click.self="confirmBox.on = false">
        <div class="modal sm">
          <h4>{{ confirmBox.title }}</h4>
          <p class="muted">{{ confirmBox.text }}</p>
          <div class="row end">
            <button class="btn" @click="confirmBox.on = false">Bekor qilish</button>
            <button :class="['btn', confirmBox.danger ? 'danger' : 'primary']" :disabled="confirmBox.busy" @click="confirmYes">{{ confirmBox.button }}</button>
          </div>
        </div>
      </div>

      <!-- qism tahriri -->
      <div v-if="part.on" class="modal-bg" @click.self="part.on = false">
        <form class="modal sm" @submit.prevent="savePart">
          <h4>{{ part.row.name }}</h4>
          <label><span>Interval (km)</span><input v-model="part.interval_km" type="number" min="0" placeholder="Bo'sh = yo'q" /></label>
          <label><span>Interval (oy)</span><input v-model="part.interval_months" type="number" min="0" placeholder="Bo'sh = yo'q" /></label>
          <label class="check"><input v-model="part.is_active" type="checkbox" /> Faol</label>
          <div class="row end">
            <button type="button" class="btn" @click="part.on = false">Bekor qilish</button>
            <button class="btn primary" :disabled="part.busy">Saqlash</button>
          </div>
        </form>
      </div>

      <!-- haydovchi tafsiloti -->
      <div v-if="detail.on" class="modal-bg" @click.self="detail.on = false">
        <div class="modal">
          <div class="row between">
            <h4>Haydovchi</h4>
            <button class="icon-btn sm" @click="detail.on = false"><Ic n="x" /></button>
          </div>
          <div v-if="detail.loading" class="center small"><div class="spin"></div></div>
          <template v-else-if="detail.data">
            <div class="d-head">
              <span class="av lg">{{ initial(detail.data.username) }}</span>
              <div class="grow">
                <b>{{ detail.data.username }}</b>
                <small>{{ detail.data.phone }} · Telegram ID: {{ detail.data.telegram_id }}</small>
                <small>Qo'shilgan: {{ fdate(detail.data.created_at) }}</small>
              </div>
              <span :class="['tag', detail.data.is_active ? 'ok' : 'bad']">{{ detail.data.is_active ? 'Faol' : 'Bloklangan' }}</span>
            </div>

            <div class="mini">
              <div><span>Jami daromad</span><b class="plus">{{ money(detail.data.total.income) }}</b></div>
              <div><span>Jami xarajat</span><b class="minus">{{ money(detail.data.total.expense) }}</b></div>
              <div><span>Jami sof foyda</span><b>{{ money(detail.data.total.profit) }}</b></div>
              <div><span>Shu oy foyda</span><b>{{ money(detail.data.month.profit) }}</b></div>
            </div>

            <h5>Mashinalar</h5>
            <div v-for="c in detail.data.cars" :key="c.id" class="item">
              <span class="ico sm"><Ic n="car" /></span>
              <div class="grow"><b>{{ c.name }}<template v-if="c.year"> ({{ c.year }})</template></b><small>{{ money(c.current_km) }} km</small></div>
              <span v-if="c.is_active" class="tag ok">Faol</span>
            </div>
            <p v-if="!detail.data.cars.length" class="muted">Mashina yo'q</p>

            <h5>Oxirgi yozuvlar</h5>
            <div v-for="r in detail.data.records" :key="r.id" class="item">
              <div class="grow"><b>{{ r.type_label }}</b><small>{{ fdate(r.date) }}<template v-if="r.car"> · {{ r.car }}</template></small></div>
              <b :class="r.is_income ? 'plus' : 'minus'">{{ r.is_income ? '+' : '-' }}{{ money(r.amount) }}</b>
            </div>
            <p v-if="!detail.data.records.length" class="muted">Yozuv yo'q</p>

            <div class="row end">
              <button :class="['btn', detail.data.is_active ? 'danger' : 'primary']" @click="toggleDriver(detail.data)">
                <Ic :n="detail.data.is_active ? 'ban' : 'check'" /> {{ detail.data.is_active ? 'Bloklash' : 'Faollashtirish' }}
              </button>
            </div>
          </template>
        </div>
      </div>

      <div :class="['toast', { on: toast.on, bad: toast.bad }]">{{ toast.text }}</div>
    </div>
  </div>
</template>

<style scoped>
.adm {
  --bg: #0b1220; --panel: #111a2e; --panel2: #16213a; --line: rgba(255, 255, 255, 0.08);
  --text: #e8edf7; --muted: #8b98b3; --amber: #fbbf24; --green: #34d399; --red: #fb7185;
  min-height: 100vh; background: var(--bg); color: var(--text);
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; font-size: 14px;
}
.adm *, .adm *::before, .adm *::after { box-sizing: border-box; }
.adm button, .adm input, .adm select { font: inherit; color: inherit; }
.ic { width: 18px; height: 18px; flex-shrink: 0; }
.grow { flex: 1; min-width: 0; }
.muted { color: var(--muted); margin: 6px 0 0; }
.err { color: var(--red); background: rgba(251, 113, 133, 0.1); padding: 10px 14px; border-radius: 12px; margin: 0 0 12px; }

.center { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; }
.center.col { flex-direction: column; gap: 14px; text-align: center; }
.center.small { min-height: 120px; }
.spin { width: 30px; height: 30px; border-radius: 50%; border: 2px solid var(--amber); border-top-color: transparent; animation: sp 0.8s linear infinite; }
@keyframes sp { to { transform: rotate(360deg); } }

/* tugmalar va inputlar */
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 18px; border-radius: 12px; border: 1px solid var(--line); background: var(--panel2); cursor: pointer; font-weight: 600; transition: 0.15s; }
.btn:hover { border-color: rgba(255, 255, 255, 0.25); }
.btn.primary { background: var(--amber); color: #1f1300; border-color: transparent; }
.btn.danger { background: rgba(251, 113, 133, 0.15); color: var(--red); border-color: rgba(251, 113, 133, 0.3); }
.btn.wide { width: 100%; }
.btn:disabled { opacity: 0.55; cursor: default; }
.icon-btn { width: 38px; height: 38px; display: inline-grid; place-items: center; border-radius: 11px; border: 1px solid var(--line); background: var(--panel); cursor: pointer; transition: 0.15s; }
.icon-btn:hover { border-color: var(--amber); color: var(--amber); }
.icon-btn.sm { width: 32px; height: 32px; margin-left: 4px; }
.icon-btn.sm .ic { width: 16px; height: 16px; }
.icon-btn.danger:hover { border-color: var(--red); color: var(--red); }
.icon-btn:disabled { opacity: 0.4; cursor: default; }
.adm input, .adm select { background: var(--panel2); border: 1px solid var(--line); border-radius: 12px; padding: 10px 14px; outline: none; min-width: 0; color-scheme: dark; }
.adm input:focus, .adm select:focus { border-color: var(--amber); }
label { display: block; margin-top: 14px; text-align: left; }
label span { display: block; font-size: 12px; color: var(--muted); margin-bottom: 6px; }
label input:not([type='checkbox']) { width: 100%; }
label.check { display: flex; align-items: center; gap: 10px; }
label.check input { width: 18px; height: 18px; accent-color: var(--amber); padding: 0; }

/* kirish */
.login { width: 100%; max-width: 380px; background: var(--panel); border: 1px solid var(--line); border-radius: 24px; padding: 34px 28px; text-align: center; }
.login h1 { margin: 16px 0 0; font-size: 24px; }
.login .btn { margin-top: 20px; }
.logo { width: 42px; height: 42px; border-radius: 12px; background: var(--amber); color: #1f1300; display: grid; place-items: center; flex-shrink: 0; }
.logo.big { width: 60px; height: 60px; border-radius: 18px; margin: 0 auto; }
.logo.big .ic { width: 30px; height: 30px; }

/* qobiq */
.shell { display: flex; min-height: 100vh; }
.side { width: 250px; flex-shrink: 0; background: var(--panel); border-right: 1px solid var(--line); padding: 20px 14px; display: flex; flex-direction: column; position: sticky; top: 0; height: 100vh; }
.brand { display: flex; align-items: center; gap: 12px; padding: 4px 8px 22px; }
.brand b { display: block; font-size: 15px; }
.brand small { color: var(--muted); font-size: 12px; }
.side nav { display: flex; flex-direction: column; gap: 4px; flex: 1; }
.nav { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 12px; border: 0; background: transparent; color: var(--muted); cursor: pointer; text-align: left; font-weight: 600; transition: 0.15s; width: 100%; }
.nav:hover { background: rgba(255, 255, 255, 0.05); color: var(--text); }
.nav.on { background: rgba(251, 191, 36, 0.14); color: var(--amber); }
.nav.out:hover { color: var(--red); }
.main { flex: 1; min-width: 0; }
.top { display: flex; align-items: center; gap: 10px; padding: 16px 28px; border-bottom: 1px solid var(--line); position: sticky; top: 0; background: rgba(11, 18, 32, 0.9); backdrop-filter: blur(10px); z-index: 5; }
.top h2 { margin: 0; font-size: 20px; }
.burger { display: none; }
.me { display: flex; align-items: center; gap: 10px; padding-left: 6px; }
.av { width: 36px; height: 36px; border-radius: 50%; display: inline-grid; place-items: center; font-weight: 800; background: rgba(251, 191, 36, 0.16); color: var(--amber); flex-shrink: 0; }
.av.lg { width: 52px; height: 52px; font-size: 20px; }
.page { padding: 24px 28px 40px; display: grid; gap: 20px; }

/* kartochkalar */
.box { background: var(--panel); border: 1px solid var(--line); border-radius: 18px; padding: 20px; }
.box h4 { margin: 0 0 16px; font-size: 15px; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.box h4 small { font-size: 12px; font-weight: 500; color: var(--muted); }
.link { background: none; border: 0; color: var(--amber); cursor: pointer; font-size: 12px; font-weight: 600; }
.hero { border-radius: 22px; padding: 26px 28px; color: #1f1300; background: linear-gradient(135deg, #fde047, #fbbf24 45%, #f59e0b); box-shadow: 0 18px 40px -20px rgba(245, 158, 11, 0.6); }
.hero-top { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; }
.hero h3 { margin: 0 0 2px; font-size: 24px; font-weight: 800; }
.hero p { margin: 0; opacity: 0.75; }
.date { background: rgba(255, 255, 255, 0.35); padding: 7px 14px; border-radius: 12px; font-weight: 700; font-size: 13px; }
.pills { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin-top: 20px; }
.pill { background: rgba(255, 255, 255, 0.35); border-radius: 16px; padding: 14px 16px; }
.pill span { display: flex; align-items: center; gap: 6px; font-size: 12px; opacity: 0.8; }
.pill b { display: block; font-size: 25px; line-height: 1.25; margin-top: 4px; }
.pill em { font-style: normal; font-size: 12px; opacity: 0.75; }
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
.stat { display: flex; align-items: center; gap: 14px; background: var(--panel); border: 1px solid var(--line); border-radius: 16px; padding: 18px; }
.stat b { display: block; font-size: 26px; line-height: 1.1; }
.stat span { display: block; opacity: 0.85; }
.stat small { color: var(--muted); font-size: 12px; }
.ico { width: 46px; height: 46px; border-radius: 13px; display: grid; place-items: center; background: rgba(251, 191, 36, 0.15); color: var(--amber); flex-shrink: 0; }
.ico.sm { width: 36px; height: 36px; border-radius: 10px; }
.cols { display: grid; grid-template-columns: 1.5fr 1fr; gap: 20px; }
.cols.even { grid-template-columns: 1fr 1fr; }
.stack { display: grid; gap: 20px; align-content: start; }

/* grafik */
.legend { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted); font-weight: 500; }
.legend i { width: 10px; height: 10px; border-radius: 3px; display: inline-block; margin-left: 8px; }
.g { background: linear-gradient(180deg, #34d399, #059669); }
.y { background: linear-gradient(180deg, #fbbf24, #d97706); }
.chart { display: flex; align-items: flex-end; gap: 10px; height: 200px; }
.day { flex: 1; height: 100%; display: flex; flex-direction: column; gap: 6px; align-items: center; }
.bb { flex: 1; width: 100%; display: flex; align-items: flex-end; justify-content: center; gap: 4px; }
.bb i { flex: 1; max-width: 22px; border-radius: 7px 7px 3px 3px; display: block; }
.day small { font-size: 11px; color: var(--muted); }
.br { margin-bottom: 14px; }
.br-top { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 6px; }
.br-top span { color: var(--muted); }
.track { height: 8px; border-radius: 99px; background: rgba(255, 255, 255, 0.08); overflow: hidden; }
.track i { display: block; height: 100%; border-radius: 99px; background: linear-gradient(90deg, #fbbf24, #f59e0b); }

/* ro'yxat qatorlari */
.item { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--line); }
.item:last-child { border-bottom: 0; }
.item b { display: block; font-size: 14px; }
.item small { color: var(--muted); font-size: 12px; }
.plus { color: var(--green); }
.minus { color: var(--red); }
.item > b { white-space: nowrap; }

/* jadval */
.toolbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.search { position: relative; flex: 1; min-width: 220px; max-width: 380px; }
.search .ic { position: absolute; left: 13px; top: 50%; transform: translateY(-50%); color: var(--muted); }
.search input { width: 100%; padding-left: 40px; }
.count { margin-left: auto; color: var(--muted); font-size: 13px; }
.table-box { padding: 0; overflow: hidden; }
.scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; min-width: 640px; color: var(--text); font-size: 14px; }
th { text-align: left; font-size: 12px; color: var(--muted); font-weight: 600; padding: 14px 18px; border-bottom: 1px solid var(--line); white-space: nowrap; }
td { color: var(--text); font-size: 14px; padding: 12px 18px; border-bottom: 1px solid var(--line); white-space: nowrap; }
tbody tr:last-child td { border-bottom: 0; }
tbody tr:hover { background: rgba(255, 255, 255, 0.03); }
tbody.dim { opacity: 0.5; }
.r { text-align: right; }
.who { display: inline-flex; align-items: center; gap: 10px; }
.empty { text-align: center; color: var(--muted); padding: 30px 0; margin: 0; }
.pager { display: flex; align-items: center; justify-content: center; gap: 14px; color: var(--muted); }
.tag { font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 99px; white-space: nowrap; display: inline-block; }
.tag.ok { background: rgba(52, 211, 153, 0.15); color: var(--green); }
.tag.bad { background: rgba(251, 113, 133, 0.15); color: var(--red); }
.tag.warn { background: rgba(251, 191, 36, 0.16); color: var(--amber); }

/* oynalar */
.modal-bg { position: fixed; inset: 0; background: rgba(3, 7, 18, 0.7); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 50; }
.modal { width: 100%; max-width: 560px; max-height: 90vh; overflow-y: auto; background: var(--panel); border: 1px solid var(--line); border-radius: 22px; padding: 24px; }
.modal.sm { max-width: 400px; }
.modal h4 { margin: 0; font-size: 17px; }
.modal h5 { margin: 20px 0 4px; font-size: 13px; color: var(--muted); font-weight: 600; }
.row { display: flex; gap: 10px; margin-top: 20px; }
.row.end { justify-content: flex-end; }
.row.between { justify-content: space-between; align-items: center; margin-top: 0; }
.d-head { display: flex; align-items: center; gap: 14px; margin-top: 16px; }
.d-head b { display: block; font-size: 17px; }
.d-head small { display: block; color: var(--muted); font-size: 12px; }
.mini { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 16px; }
.mini div { background: var(--panel2); border-radius: 14px; padding: 12px 14px; }
.mini span { display: block; font-size: 12px; color: var(--muted); }
.mini b { font-size: 17px; }
.toast { position: fixed; left: 50%; bottom: 26px; transform: translate(-50%, 30px); opacity: 0; pointer-events: none; background: #1d2a47; border: 1px solid var(--line); padding: 12px 20px; border-radius: 14px; font-weight: 600; transition: 0.25s; z-index: 60; }
.toast.on { opacity: 1; transform: translate(-50%, 0); }
.toast.bad { color: var(--red); }

/* mobil */
.backdrop { display: none; }
@media (max-width: 960px) {
  .cols, .cols.even { grid-template-columns: 1fr; }
}
@media (max-width: 860px) {
  .side { position: fixed; left: 0; top: 0; z-index: 40; transform: translateX(-100%); transition: transform 0.25s; }
  .side.open { transform: none; }
  .backdrop { display: block; position: fixed; inset: 0; background: rgba(3, 7, 18, 0.6); z-index: 30; }
  .burger { display: inline-grid; }
  .top { padding: 12px 16px; }
  .page { padding: 16px 14px 32px; }
  .me-name { display: none; }
  .hero { padding: 20px; }
  .pills { grid-template-columns: 1fr 1fr; gap: 10px; }
  .pill { padding: 12px; }
  .pill b { font-size: 20px; }
  .stats { grid-template-columns: 1fr 1fr; gap: 10px; }
  .stat { padding: 14px; gap: 10px; }
  .stat b { font-size: 22px; }
  .ico { width: 38px; height: 38px; }
}
</style>
