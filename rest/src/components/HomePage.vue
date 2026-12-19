<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import Icon from './Icon.vue'
import MileageCard from './MileageCard.vue'
import CarsPage from './CarsPage.vue'
import HistoryPage from './HistoryPage.vue'
import StatsPage from './StatsPage.vue'
import RemindersPage from './RemindersPage.vue'
import MarketplacePage from './MarketplacePage.vue'
import { useDriver } from '../composables/useDriver.js'
import { api } from '../api.js'

const props = defineProps({ username: String })
const emit = defineEmits(['logout', 'profile-updated'])

const { cars, activeCar, summary, todayRecords, loaded, loadError, refresh, addRecord, reminders, refreshReminders } = useDriver()

const profileName = ref(props.username || '')
const showEditProfile = ref(false)
const showPassword = ref(false)
const showForgotPassword = ref(false)
const showLogoutConfirm = ref(false)
const showDeleteConfirm = ref(false)

const editName = ref(props.username || '')
const editError = ref('')
const savingProfile = ref(false)

const oldPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const passwordError = ref('')
const savingPassword = ref(false)

const deletePassword = ref('')
const deleteError = ref('')
const deletingAccount = ref(false)

const botUrl = import.meta.env.VITE_BOT_URL || 'https://t.me/haydovchihisob_bot'

/* ---------- yordamchi funksiyalar ---------- */
const fmt = (n) => String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

const months = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']
const now = new Date()
const todayText = `Bugun, ${now.getDate()}-${months[now.getMonth()]}`

/* ---------- navigatsiya ---------- */
const tab = ref('home')
const historyCarId = ref(null)
const nav = [
  { key: 'home', label: 'Bosh sahifa', short: 'Bosh sahifa', icon: 'home' },
  { key: 'history', label: 'Mashina tarixi', short: 'Tarix', icon: 'clock' },
  { key: 'reminders', label: 'Eslatmalar', short: 'Eslatma', icon: 'bell' },
  { key: 'stats', label: 'Statistika', short: 'Statistika', icon: 'gauge' },
  { key: 'cars', label: 'Mashinalarim', short: 'Mashinalar', icon: 'car' },
  { key: 'profile', label: 'Profil', short: 'Profil', icon: 'user' },
  { key: 'market', label: 'Mashina bozori', short: 'Bozor', icon: 'car' },
]
const openHistory = (carId = null) => {
  historyCarId.value = carId
  tab.value = 'history'
}

/* ---------- telefon pastki menyusi: 5 ta asosiy + "Yana" ---------- */
const mobileNav = [
  { key: 'home', short: 'Bosh sahifa', icon: 'home' },
  { key: 'history', short: 'Tarix', icon: 'clock' },
  { key: 'reminders', short: 'Eslatma', icon: 'bell' },
  { key: 'cars', short: 'Mashinalar', icon: 'car' },
  { key: 'more', short: 'Yana', icon: 'grid' },
]
const moreItems = [
  { key: 'stats', label: 'Statistika', icon: 'gauge' },
  { key: 'market', label: 'Mashina bozori', icon: 'car' },
  { key: 'profile', label: 'Profil', icon: 'user' },
]
const showMore = ref(false)
const isActive = (key) => (key === 'more' ? moreItems.some((i) => i.key === tab.value) : tab.value === key)
const go = (key) => {
  showMore.value = false
  if (key === 'history') openHistory()
  else tab.value = key
}

/* ---------- eslatmalar: belgi va "Keyingi xizmat" kartasi ---------- */
const alertCount = computed(() => (reminders.value?.counts?.overdue || 0) + (reminders.value?.counts?.soon || 0))

const RANK = { overdue: 0, soon: 1, ok: 2 }
// km va kunni taqqoslash uchun taxminiy: kuniga ~150 km
const etaDays = (x) => Math.min(x.days_left ?? 1e9, x.km_left != null ? x.km_left / 150 : 1e9)
const upcoming = computed(() => {
  const r = reminders.value
  if (!r) return []
  const parts = r.parts
    .filter((p) => p.status in RANK)
    .map((p) => ({ key: 'p' + p.part, kind: 'part', title: p.name, status: p.status, km_left: p.km_left, days_left: p.days_left }))
  const docs = r.documents.map((d) => ({ key: 'd' + d.id, kind: 'doc', title: d.title, status: d.status, km_left: null, days_left: d.days_left }))
  return [...parts, ...docs]
    .sort((a, b) => RANK[a.status] - RANK[b.status] || etaDays(a) - etaDays(b))
    .slice(0, 4)
})
const statusStyle = {
  overdue: 'bg-rose-400/15 text-rose-400',
  soon: 'bg-amber-400/15 text-amber-400',
  ok: 'bg-emerald-400/15 text-emerald-400',
}
const leftText = (x) => {
  const bits = []
  if (x.km_left != null) bits.push(x.km_left <= 0 ? `${fmt(x.km_left)} km o'tib ketgan` : `${fmt(x.km_left)} km qoldi`)
  if (x.days_left != null) bits.push(x.days_left <= 0 ? `${fmt(x.days_left)} kun o'tib ketgan` : `${fmt(x.days_left)} kun qoldi`)
  return bits.join(' · ')
}

/* ---------- yozuvlar (daromad / xarajat): hammasi serverdan ---------- */
const types = [
  { key: 'taksi', label: 'Taksi', short: 'Taksi', income: true },
  { key: 'benzin', label: 'Benzin', short: 'Benzin' },
  { key: 'gaz', label: 'Gaz', short: 'Gaz' },
  { key: 'moy', label: 'Moy', short: 'Moy' },
  { key: 'wash', label: 'Mashina yuvish', short: 'Yuvish' },
  { key: 'repair', label: 'Ta\'mirlash', short: 'Ta\'mir' },
  { key: 'food', label: 'Ovqat', short: 'Ovqat' },
  { key: 'parking', label: 'Parkovka', short: 'Parkovka' },
  { key: 'toll', label: 'To\'lovli yo\'l', short: 'To\'lov' },
  { key: 'parts', label: 'Ehtiyot qismlar', short: 'Ehtiyot' },
]
const typeLabel = (key) => types.find((t) => t.key === key)?.label ?? key

const income = computed(() => summary.value?.income ?? 0)
const expense = computed(() => summary.value?.expense ?? 0)
const profit = computed(() => summary.value?.profit ?? 0)

/* ---------- yozish oynasi ---------- */
const showAdd = ref(false)
const addType = ref('taksi')
const addAmount = ref('')
const addError = ref('')
const saving = ref(false)
const openAdd = (type = 'taksi') => {
  addType.value = type
  addAmount.value = ''
  addError.value = ''
  showAdd.value = true
}
const submitAdd = async () => {
  const amount = parseInt(String(addAmount.value).replace(/\D/g, ''), 10)
  if (!amount) return (addError.value = 'Summani kiriting')
  saving.value = true
  try {
    await addRecord(addType.value, amount) // serverga yoziladi, so'ng hisob qayta yuklanadi
    showAdd.value = false
  } catch (e) {
    addError.value = e.message
  } finally {
    saving.value = false
  }
}

/* ---------- ma'lumotni yangilab turish ---------- */
// Bot orqali yozilgan narsa ham saytda ko'rinishi uchun: har 10 soniyada va sahifaga qaytganda
let timer
let remTimer
const onVisible = () => {
  if (document.visibilityState === 'visible') {
    refresh()
    refreshReminders()
  }
}

onMounted(async () => {
  await refresh()
  refreshReminders()
  // Mashina yo'q bo'lsa — darrov "Mashinalarim"ga o'tib, qo'shishni so'raymiz
  if (loaded.value && !cars.value.length) tab.value = 'cars'
  timer = setInterval(refresh, 10000)
  remTimer = setInterval(refreshReminders, 60000)
  document.addEventListener('visibilitychange', onVisible)
})
onUnmounted(() => {
  clearInterval(timer)
  clearInterval(remTimer)
  document.removeEventListener('visibilitychange', onVisible)
})

watch(() => props.username, (value) => {
  profileName.value = value || ''
  editName.value = value || ''
})

const openEditProfile = () => {
  editName.value = profileName.value
  editError.value = ''
  showEditProfile.value = true
}

const saveProfile = async () => {
  const name = editName.value.trim()
  if (!name) {
    editError.value = 'Ismingizni kiriting'
    return
  }
  savingProfile.value = true
  editError.value = ''
  try {
    const data = await api.post('/auth/me/', { username: name })
    profileName.value = data?.username || name
    emit('profile-updated', profileName.value)
    showEditProfile.value = false
  } catch (e) {
    try {
      const data = await api.patch('/auth/me/', { username: name })
      profileName.value = data?.username || name
      emit('profile-updated', profileName.value)
      showEditProfile.value = false
    } catch (patchError) {
      editError.value = patchError.message || e.message
    }
  } finally {
    savingProfile.value = false
  }
}

const openPassword = () => {
  oldPassword.value = ''
  newPassword.value = ''
  confirmPassword.value = ''
  passwordError.value = ''
  showPassword.value = true
}

const savePassword = async () => {
  if (!oldPassword.value || !newPassword.value) {
    passwordError.value = 'Hozirgi va yangi parolni kiriting'
    return
  }
  if (newPassword.value.length < 6) {
    passwordError.value = 'Yangi parol kamida 6 belgidan iborat bo‘lsin'
    return
  }
  if (newPassword.value !== confirmPassword.value) {
    passwordError.value = 'Yangi parollar bir xil emas'
    return
  }
  savingPassword.value = true
  passwordError.value = ''
  try {
    await api.post('/auth/change-password/', {
      old_password: oldPassword.value,
      new_password: newPassword.value,
    })
    showPassword.value = false
  } catch (e) {
    passwordError.value = e.message
  } finally {
    savingPassword.value = false
  }
}

const deleteAccount = async () => {
  if (!deletePassword.value) {
    deleteError.value = 'Akkauntni tasdiqlash uchun parolni kiriting'
    return
  }
  deletingAccount.value = true
  deleteError.value = ''
  try {
    await api.del('/auth/me/', { password: deletePassword.value })
    emit('logout')
  } catch (e) {
    deleteError.value = e.message
  } finally {
    deletingAccount.value = false
  }
}

const confirmLogout = () => {
  showLogoutConfirm.value = false
  emit('logout')
}

/* ---------- Mavzu va maqsad ---------- */
const theme = ref(localStorage.getItem('theme') || 'dark')
const toggleTheme = () => {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  localStorage.setItem('theme', theme.value)
}

const monthlyGoal = ref(Number(localStorage.getItem('monthlyGoal')) || 5_000_000)
const goalDraft = ref(monthlyGoal.value)
const showGoal = ref(false)
const goalProgress = computed(() => {
  const current = Number(summary.value?.profit || 0)
  return monthlyGoal.value > 0 ? Math.min(100, Math.max(0, Math.round((current / monthlyGoal.value) * 100))) : 0
})
const saveGoal = () => {
  const value = Number(String(goalDraft.value).replace(/\D/g, ''))
  if (!value) return
  monthlyGoal.value = value
  localStorage.setItem('monthlyGoal', String(value))
  showGoal.value = false
}
</script>

<template>
  <div
    class="min-h-screen font-sans md:flex"
    :class="theme === 'light' ? 'theme-light bg-slate-100 text-slate-900' : 'bg-[#0a101c] text-white'"
  >
    <!-- ================= SIDEBAR (planshet + noutbuk) ================= -->
    <aside
      class="sticky top-0 hidden h-screen shrink-0 flex-col justify-between border-r border-white/5 bg-[#0d1524] py-4 md:flex md:w-14 md:items-center lg:w-56 lg:items-stretch lg:px-3"
    >
      <div class="flex flex-col gap-2 md:items-center lg:items-stretch">
        <div class="mb-4 flex items-center gap-2.5 lg:px-2">
          <img src="http://localhost:8000/static/img/haydovchihisob-icon.svg" alt="rasm" class="h-8 w-8 rounded-lg" />
          <span class="hidden text-sm font-bold lg:inline">HaydovchiHisob</span>
        </div>

        <button
          v-for="item in nav"
          :key="item.key"
          @click="item.key === 'history' ? openHistory() : (tab = item.key)"
          :class="[
            'relative items-center gap-3 text-sm font-medium transition md:h-9 md:w-9 md:justify-center md:rounded-full lg:h-auto lg:w-auto lg:justify-start lg:rounded-xl lg:px-3 lg:py-2.5',
            item.key === 'profile' ? 'hidden lg:flex' : 'flex',
            tab === item.key ? 'bg-amber-400/15 text-amber-400' : 'text-slate-400 hover:bg-white/5 hover:text-white',
          ]"
        >
          <Icon :name="item.icon" class="h-4 w-4" />
          <span class="hidden lg:inline">{{ item.label }}</span>
          <span
            v-if="item.key === 'reminders' && alertCount"
            class="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white lg:static lg:ml-auto"
          >
            {{ alertCount }}
          </span>
        </button>
      </div>

      <div>
        <button
          @click="tab = 'profile'"
          :class="[
            'flex h-9 w-9 items-center justify-center rounded-full transition lg:hidden',
            tab === 'profile' ? 'bg-amber-400/15 text-amber-400' : 'text-slate-400 hover:bg-white/5',
          ]"
        >
          <Icon name="user" class="h-4 w-4" />
        </button>
        <button
          @click="showLogoutConfirm = true"
          class="hidden w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white lg:flex"
        >
          <Icon name="logout" class="h-4 w-4" />
          Chiqish
        </button>
      </div>
    </aside>

    <!-- ================= ASOSIY QISM ================= -->
    <main class="relative min-w-0 flex-1 px-4 pb-32 pt-4 md:px-6 md:pb-8 md:pt-6 lg:px-8">
      <div
        class="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top_right,rgba(251,191,36,0.10),transparent_65%)]"
      ></div>

      <!-- Sarlavha: telefon -->
      <header class="relative flex items-center justify-between md:hidden">
        <div class="flex items-center gap-3">
          <div class="flex h-10 w-10 items-center justify-center rounded-full bg-amber-400 text-slate-900">
            <Icon name="user" class="h-5 w-5" />
          </div>
          <div>
            <div class="text-sm font-bold">Salom, haydovchi</div>
            <div class="text-[11px] text-slate-400">{{ todayText }}</div>
          </div>
        </div>
        <button @click="tab = 'cars'" class="flex h-9 w-9 items-center justify-center rounded-full bg-[#131c2e] text-amber-400">
          <Icon name="car" class="h-4 w-4" />
        </button>
      </header>

      <!-- Sarlavha: planshet + noutbuk -->
      <header class="relative hidden items-start justify-between md:flex">
        <div>
          <h1 class="text-xl font-extrabold tracking-tight lg:text-2xl">Salom, haydovchi</h1>
          <div class="mt-0.5 text-[11px] text-slate-400">{{ todayText }}</div>
        </div>
        <div class="flex items-center gap-2">
          <button
            @click="tab = 'cars'"
            class="hidden items-center gap-2 rounded-xl border border-white/5 bg-[#131c2e] px-4 py-2 text-xs font-semibold lg:flex"
          >
            <Icon name="car" class="h-4 w-4" />
            {{ activeCar ? activeCar.name : 'Mening mashinam' }}
          </button>
          <button
            @click="openAdd()"
            class="flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-900 transition hover:bg-amber-300"
          >
            <Icon name="send" class="h-4 w-4" />
            Yozish
          </button>
        </div>
      </header>

      <!-- ============ BOSH SAHIFA ============ -->
      <template v-if="tab === 'home'">
        <p v-if="loadError" class="relative mt-4 rounded-xl border border-rose-400/20 bg-rose-400/10 px-3 py-2.5 text-xs font-semibold text-rose-300">
          {{ loadError }}
        </p>
        <button
          v-if="loaded && !activeCar"
          @click="tab = 'cars'"
          class="relative mt-4 flex w-full items-center justify-between gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2.5 text-left text-xs font-semibold text-amber-300"
        >
          <span class="flex items-center gap-2"><Icon name="car" class="h-4 w-4" /> Mashina qo'shing: hisob mashina bo'yicha yuritiladi</span>
          <Icon name="chevron" class="h-4 w-4" />
        </button>
        <button
          v-else-if="activeCar"
          @click="tab = 'cars'"
          class="relative mt-4 flex w-full items-center justify-between gap-2 rounded-xl border border-white/5 bg-[#111b2d] px-3 py-2.5 text-left text-xs"
        >
          <span class="flex items-center gap-2 font-semibold">
            <Icon name="car" class="h-4 w-4 text-amber-400" />
            {{ activeCar.name }}
            <span class="font-normal text-slate-400">· {{ activeCar.year ? activeCar.year + ' yil · ' : '' }}{{ fmt(activeCar.current_km) }} km</span>
          </span>
          <span v-if="cars.length > 1" class="text-[11px] font-semibold text-amber-400">Almashtirish</span>
        </button>

        <div class="relative mt-4 grid gap-5 md:grid-cols-[1.25fr_1fr] lg:grid-cols-[1.45fr_1fr]">
          <!-- Chap ustun -->
          <div class="space-y-5">
            <!-- Sof foyda -->
            <div
              class="rounded-3xl bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 p-4 text-slate-900 shadow-[0_20px_50px_-20px_rgba(251,191,36,0.55)] md:p-5"
            >
              <div class="flex items-center gap-2 text-xs font-medium text-slate-800/80">
                <Icon name="wallet" class="h-4 w-4" />
                Bugungi sof foyda
              </div>
              <div class="mt-2 flex items-baseline gap-2">
                <span class="text-4xl font-extrabold tracking-tight lg:text-5xl">
                  {{ profit < 0 ? '−' : '' }}{{ fmt(profit) }}
                </span>
                <span class="text-sm font-semibold">so'm</span>
              </div>
              <div class="mt-4 grid grid-cols-2 gap-2.5">
                <div class="flex items-center gap-2 rounded-xl bg-amber-700/20 px-3 py-2">
                  <Icon name="up" class="h-4 w-4 text-emerald-800" />
                  <div>
                    <div class="text-[10px] font-medium text-slate-800/70">Daromad</div>
                    <div class="text-sm font-bold">{{ fmt(income) }}</div>
                  </div>
                </div>
                <div class="flex items-center gap-2 rounded-xl bg-amber-700/20 px-3 py-2">
                  <Icon name="down" class="h-4 w-4 text-rose-800" />
                  <div>
                    <div class="text-[10px] font-medium text-slate-800/70">Xarajat</div>
                    <div class="text-sm font-bold">{{ fmt(expense) }}</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Oylik maqsad -->
            <div class="rounded-2xl border border-white/5 bg-[#111b2d] p-4">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <div class="text-xs font-bold">Oylik maqsad</div>
                  <div class="mt-1 text-[10px] text-slate-400">{{ fmt(summary?.profit || 0) }} / {{ fmt(monthlyGoal) }} so'm</div>
                </div>
                <button @click="showGoal = true" class="rounded-lg bg-white/5 px-3 py-2 text-[10px] font-semibold hover:bg-white/10">Maqsadni o'zgartirish</button>
              </div>
              <div class="mt-3 h-2.5 overflow-hidden rounded-full bg-white/5">
                <div class="h-full rounded-full bg-amber-400 transition-all" :style="{ width: goalProgress + '%' }"></div>
              </div>
              <div class="mt-1.5 text-right text-[10px] font-bold text-amber-400">{{ goalProgress }}%</div>
            </div>

            <!-- Tezkor yozish -->
            <div>
              <div class="flex items-center justify-between">
                <h2 class="text-sm font-bold">Tezkor yozish</h2>
                <span class="text-[11px] text-slate-400">Telegram bot orqali</span>
              </div>
              <div class="mt-3 grid grid-cols-5 gap-2">
                <button
                  v-for="t in types"
                  :key="t.key"
                  @click="openAdd(t.key)"
                  class="flex flex-col items-center gap-1.5 rounded-2xl border border-white/5 bg-[#111b2d] px-1 py-2.5 transition hover:border-amber-400/40 active:scale-95"
                >
                  <span
                    :class="[
                      'flex h-9 w-9 items-center justify-center rounded-xl',
                      t.income ? 'bg-emerald-400/15 text-emerald-400' : 'bg-amber-400/15 text-amber-400',
                    ]"
                  >
                    <Icon :name="t.key" class="h-[18px] w-[18px]" />
                  </span>
                  <span class="w-full truncate text-center text-[10px] font-semibold text-slate-300">{{ t.short }}</span>
                </button>
              </div>
            </div>

            <!-- Mashina probegi -->
            <MileageCard @need-car="tab = 'cars'" />

            <!-- To'liq tarix (noutbuk) -->
            <button
              @click="openHistory()"
              class="hidden w-full items-center justify-between rounded-xl border border-white/5 bg-[#111b2d] px-4 py-3 text-xs font-semibold lg:flex"
            >
              <span class="flex items-center gap-2"><Icon name="clock" class="h-4 w-4" /> Mashinaning to'liq tarixi</span>
              <Icon name="chevron" class="h-4 w-4 text-slate-400" />
            </button>
          </div>

          <!-- O'ng ustun -->
          <div class="space-y-4">
            <div class="rounded-2xl border border-white/5 bg-[#111b2d] p-4">
              <div class="flex items-center justify-between">
                <h2 class="text-sm font-bold">Bugungi tarix<span v-if="activeCar" class="font-normal text-slate-400"> · {{ activeCar.name }}</span></h2>
                <span class="text-[11px] text-slate-400">{{ todayRecords.length }} ta yozuv</span>
              </div>
              <div class="mt-2 divide-y divide-white/5">
                <div v-for="r in todayRecords" :key="r.id" class="flex items-center gap-3 py-3">
                  <span
                    :class="[
                      'flex h-9 w-9 items-center justify-center rounded-full',
                      r.type === 'taksi' ? 'bg-emerald-400/15 text-emerald-400' : 'bg-rose-400/15 text-rose-400',
                    ]"
                  >
                    <Icon :name="r.type === 'taksi' ? 'up' : r.type" class="h-4 w-4" />
                  </span>
                  <div class="flex-1">
                    <div class="text-xs font-bold">{{ typeLabel(r.type) }}</div>
                    <div class="text-[10px] text-slate-400">{{ r.type === 'taksi' ? 'Daromad' : 'Xarajat' }}</div>
                  </div>
                  <div :class="['text-xs font-bold', r.type === 'taksi' ? 'text-emerald-400' : 'text-rose-400']">
                    {{ r.type === 'taksi' ? '+' : '−' }}{{ fmt(r.amount) }}
                  </div>
                </div>
                <p v-if="!todayRecords.length" class="py-6 text-center text-xs text-slate-500">Bugun hali yozuv yo'q</p>
              </div>
            </div>

            <!-- Bot kartochkasi (planshet + noutbuk) -->
            <div class="hidden rounded-2xl border border-white/5 bg-gradient-to-br from-[#14213a] to-[#111b2d] p-4 md:block">
              <h2 class="text-sm font-bold">Ovoz yuboring, bot yozib qo'yadi</h2>
              <p class="mt-1 text-[11px] leading-relaxed text-slate-400">
                Botda mikrofon tugmasini bosib ayting: «Cobaltga benzin quydim 20 ming». Bot mashinaga yozadi va sof foydadan ayiradi.
              </p>
              <a
                :href="botUrl"
                target="_blank"
                class="mt-3 flex items-center justify-center gap-2 rounded-lg bg-sky-400 py-2.5 text-xs font-bold text-slate-900 transition hover:bg-sky-300"
              >
                <Icon name="send" class="h-4 w-4" />
                Botni ochish
              </a>
            </div>

            <!-- Keyingi xizmat -->
            <div class="rounded-2xl border border-white/5 bg-[#111b2d] p-4">
              <div class="flex items-center justify-between">
                <h2 class="flex items-center gap-2 text-sm font-bold">
                  <Icon name="bell" class="h-4 w-4 text-amber-400" />
                  Keyingi xizmat
                </h2>
                <button @click="tab = 'reminders'" class="text-[11px] font-semibold text-amber-400">Hammasi</button>
              </div>

              <div v-if="upcoming.length" class="mt-3 space-y-2">
                <button
                  v-for="x in upcoming"
                  :key="x.key"
                  @click="tab = 'reminders'"
                  class="flex w-full items-center gap-3 rounded-xl border border-white/5 bg-[#0d1626] p-3 text-left"
                >
                  <span :class="['flex h-8 w-8 shrink-0 items-center justify-center rounded-full', statusStyle[x.status]]">
                    <Icon :name="x.kind === 'doc' ? 'doc' : x.status === 'ok' ? 'check' : 'alert'" class="h-4 w-4" />
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-xs font-bold">{{ x.title }}</span>
                    <span class="block text-[10px] text-slate-400">{{ leftText(x) }}</span>
                  </span>
                </button>
              </div>

              <div v-else class="mt-3 rounded-xl border border-dashed border-white/10 p-4 text-center">
                <p class="text-[11px] leading-relaxed text-slate-400">
                  Hali belgilanmagan. Oxirgi marta nima va qachon almashtirilganini kiriting, sayt o'zi eslatib turadi.
                </p>
                <button
                  @click="tab = 'reminders'"
                  class="mt-3 rounded-lg bg-amber-400 px-4 py-2 text-[11px] font-bold text-slate-900 hover:bg-amber-300"
                >
                  Belgilash
                </button>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- ============ MASHINA TARIXI ============ -->
      <HistoryPage
        v-else-if="tab === 'history'"
        :car-id="historyCarId ?? undefined"
        @select="(id) => (historyCarId = id)"
        @go-cars="tab = 'cars'"
      />

      <!-- ============ ESLATMALAR ============ -->
      <RemindersPage v-else-if="tab === 'reminders'" @go-cars="tab = 'cars'" />

      <!-- ============ STATISTIKA ============ -->
      <StatsPage v-else-if="tab === 'stats'" @go-cars="tab = 'cars'" />

      <!-- ============ MASHINALARIM ============ -->
      <CarsPage v-else-if="tab === 'cars'" @history="openHistory" />

      <!-- ============ MASHINA BOZORI ============ -->
      <MarketplacePage v-else-if="tab === 'market'" />

      <!-- ============ PROFIL ============ -->
      <template v-else>
        <div class="relative mx-auto mt-6 max-w-md space-y-3">
          <div class="rounded-2xl border border-white/5 bg-[#111b2d] p-5 text-center">
            <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-400 text-slate-900">
              <Icon name="user" class="h-8 w-8" />
            </div>
            <div class="mt-3 text-sm font-bold">{{ profileName }}</div>
            <div class="text-[11px] text-slate-400">Haydovchi</div>
          </div>

          <div class="overflow-hidden rounded-2xl border border-white/5 bg-[#111b2d]">
            <button @click="openEditProfile" class="flex w-full items-center justify-between px-4 py-3.5 text-xs hover:bg-white/5">
              <span class="flex items-center gap-2"><Icon name="user" class="h-4 w-4 text-amber-400" /> Ismni o'zgartirish</span>
              <Icon name="chevron" class="h-4 w-4 text-slate-500" />
            </button>
            <button @click="openPassword" class="flex w-full items-center justify-between border-t border-white/5 px-4 py-3.5 text-xs hover:bg-white/5">
              <span class="flex items-center gap-2"><Icon name="lock" class="h-4 w-4 text-amber-400" /> Parolni o'zgartirish</span>
              <Icon name="chevron" class="h-4 w-4 text-slate-500" />
            </button>
            <button @click="showForgotPassword = true" class="flex w-full items-center justify-between border-t border-white/5 px-4 py-3.5 text-xs hover:bg-white/5">
              <span class="flex items-center gap-2"><Icon name="help" class="h-4 w-4 text-sky-400" /> Parolimni unutdim</span>
              <Icon name="chevron" class="h-4 w-4 text-slate-500" />
            </button>
          </div>

          <button @click="showLogoutConfirm = true" class="flex w-full items-center justify-center gap-2 rounded-xl border border-white/5 bg-[#111b2d] py-3 text-xs font-semibold hover:bg-white/5">
            <Icon name="logout" class="h-4 w-4" /> Chiqish
          </button>

          <button @click="deletePassword = ''; deleteError = ''; showDeleteConfirm = true" class="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/20 bg-rose-400/10 py-3 text-xs font-semibold text-rose-300 hover:bg-rose-400/15">
            Akkauntni o'chirish
          </button>
        </div>
      </template>
    </main>

    <!-- Suzuvchi "Yozish" tugmasi (telefon) -->
    <button
      v-if="tab === 'home'"
      @click="openAdd()"
      class="fixed bottom-24 right-4 z-30 flex items-center gap-2 rounded-full bg-amber-400 px-5 py-3 text-xs font-bold text-slate-900 shadow-[0_10px_30px_-5px_rgba(251,191,36,0.6)] md:hidden"
    >
      <Icon name="send" class="h-4 w-4" />
      Yozish
    </button>

    <!-- Pastki menyu (telefon): suzuvchi panel -->
    <nav
      class="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-30 flex items-center rounded-2xl border border-white/10 bg-[#0d1524]/90 p-1.5 shadow-[0_12px_40px_-10px_rgba(0,0,0,0.8)] backdrop-blur-xl md:hidden"
    >
      <button
        v-for="item in mobileNav"
        :key="item.key"
        @click="item.key === 'more' ? (showMore = true) : go(item.key)"
        :class="[
          'relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition active:scale-95',
          isActive(item.key) ? 'bg-amber-400/15 text-amber-400' : 'text-slate-400',
        ]"
      >
        <Icon :name="item.icon" class="h-5 w-5" />
        {{ item.short }}
        <span
          v-if="item.key === 'reminders' && alertCount"
          class="absolute right-[20%] top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white"
        >
          {{ alertCount }}
        </span>
      </button>
    </nav>

    <!-- "Yana" oynasi (telefon) -->
    <div
      v-if="showMore"
      class="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm md:hidden"
      @click.self="showMore = false"
    >
      <div class="w-full rounded-t-3xl border-t border-white/10 bg-[#131c2e] p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        <div class="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15"></div>
        <div class="grid grid-cols-3 gap-2.5">
          <button
            v-for="item in moreItems"
            :key="item.key"
            @click="go(item.key)"
            :class="[
              'flex flex-col items-center gap-2 rounded-2xl border bg-[#0d1626] py-4 text-[11px] font-semibold transition active:scale-95',
              tab === item.key ? 'border-amber-400/40 text-amber-400' : 'border-white/5 text-slate-200',
            ]"
          >
            <span class="flex h-10 w-10 items-center justify-center rounded-full bg-amber-400/15 text-amber-400">
              <Icon :name="item.icon" class="h-5 w-5" />
            </span>
            {{ item.label }}
          </button>
        </div>
        <button
          @click="showMore = false; showLogoutConfirm = true"
          class="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-rose-400/10 py-3 text-xs font-semibold text-rose-300"
        >
          <Icon name="logout" class="h-4 w-4" />
          Chiqish
        </button>
      </div>
    </div>

    <!-- Yozish oynasi -->
    <div
      v-if="showAdd"
      class="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center md:p-4"
      @click.self="showAdd = false"
    >
      <div class="w-full max-w-sm rounded-t-3xl border border-white/10 bg-[#131c2e] p-5 md:rounded-3xl">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold">Yangi yozuv</h3>
          <button @click="showAdd = false" class="text-slate-400 hover:text-white">
            <Icon name="close" class="h-5 w-5" />
          </button>
        </div>

        <div class="mt-4 grid grid-cols-4 gap-2">
          <button
            v-for="t in types"
            :key="t.key"
            @click="addType = t.key"
            :class="[
              'rounded-lg py-2 text-[11px] font-semibold transition',
              addType === t.key ? 'bg-amber-400 text-slate-900' : 'bg-white/5 text-slate-300',
            ]"
          >
            {{ t.label }}
          </button>
        </div>
        <p class="mt-2 text-[10px] text-slate-500">Taksi — daromad, qolganlari — xarajat hisoblanadi.</p>

        <label class="mt-4 block text-[11px] font-semibold text-slate-200">Summa (so'm)</label>
        <input
          v-model="addAmount"
          type="text"
          inputmode="numeric"
          placeholder="Masalan: 30000"
          @keyup.enter="submitAdd"
          class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
        />

        <p v-if="addError" class="mt-3 text-[11px] font-medium text-rose-400">{{ addError }}</p>
        <p v-if="activeCar" class="mt-2 text-[10px] text-slate-500">«{{ activeCar.name }}» mashinasiga yoziladi.</p>

        <button
          @click="submitAdd"
          :disabled="saving"
          class="mt-5 w-full rounded-lg bg-amber-400 py-2.5 text-xs font-bold text-slate-900 hover:bg-amber-300 disabled:opacity-60"
        >
          {{ saving ? 'Saqlanmoqda…' : 'Saqlash' }}
        </button>
      </div>
    </div>

    <!-- Profilni tahrirlash oynasi -->
    <div
      v-if="showEditProfile"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      @click.self="showEditProfile = false"
    >
      <div class="w-full max-w-sm rounded-2xl border border-white/10 bg-[#131c2e] p-6">
        <h3 class="text-sm font-bold">Profilni tahrirlash</h3>
        <p class="mt-1 text-xs text-slate-400">Ismingizni o'zgartiring</p>

        <div class="mt-4">
          <label class="block text-[11px] font-semibold text-slate-200">Ism</label>
          <input
            v-model="editName"
            type="text"
            placeholder="Masalan: Haydovchi"
            @keyup.enter="saveProfile"
            class="mt-1 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
          />
          <p v-if="editError" class="mt-2 text-[11px] font-medium text-rose-400">{{ editError }}</p>
        </div>

        <button
          @click="saveProfile"
          :disabled="savingProfile"
          class="mt-5 w-full rounded-lg bg-amber-400 py-2.5 text-xs font-bold text-slate-900 hover:bg-amber-300 disabled:opacity-60"
        >
          {{ savingProfile ? 'Saqlanmoqda…' : 'Saqlash' }}
        </button>
      </div>
    </div>

    <!-- Parolni o'zgartirish oynasi -->
    <div
      v-if="showPassword"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      @click.self="showPassword = false"
    >
      <div class="w-full max-w-sm rounded-2xl border border-white/10 bg-[#131c2e] p-6">
        <h3 class="text-sm font-bold">Parolni o'zgartirish</h3>
        <p class="mt-1 text-xs text-slate-400">Hisobingizni xavfsizligi uchun</p>

        <div class="mt-4">
          <label class="block text-[11px] font-semibold text-slate-200">Hozirgi parol</label>
          <input
            v-model="oldPassword"
            type="password"
            placeholder="Hozirgi parolingizni kiriting"
            @keyup.enter="savePassword"
            class="mt-1 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
          />

          <label class="mt-4 block text-[11px] font-semibold text-slate-200">Yangi parol</label>
          <input
            v-model="newPassword"
            type="password"
            placeholder="Yangi parolni kiriting"
            @keyup.enter="savePassword"
            class="mt-1 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
          />

          <label class="mt-4 block text-[11px] font-semibold text-slate-200">Yangi parolni tasdiqlang</label>
          <input
            v-model="confirmPassword"
            type="password"
            placeholder="Yangi parolni tasdiqlang"
            @keyup.enter="savePassword"
            class="mt-1 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
          />
          <p v-if="passwordError" class="mt-3 text-[11px] font-medium text-rose-400">{{ passwordError }}</p>
        </div>

        <button
          @click="savePassword"
          :disabled="savingPassword"
          class="mt-5 w-full rounded-lg bg-amber-400 py-2.5 text-xs font-bold text-slate-900 hover:bg-amber-300 disabled:opacity-60"
        >
          {{ savingPassword ? 'Saqlanmoqda…' : 'Saqlash' }}
        </button>
      </div>
    </div>

    <!-- Akkauntni o'chirish tasdiqlash oynasi -->
    <div
      v-if="showDeleteConfirm"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      @click.self="showDeleteConfirm = false"
    >
      <div class="w-full max-w-sm rounded-2xl border border-white/10 bg-[#131c2e] p-6">
        <h3 class="text-sm font-bold">Akkauntni o'chirish</h3>
        <p class="mt-1 text-xs text-slate-400">Akkauntingizni o'chirishni tasdiqlang</p>

        <div class="mt-4">
          <label class="block text-[11px] font-semibold text-slate-200">Parol</label>
          <input
            v-model="deletePassword"
            type="password"
            placeholder="Parolingizni kiriting"
            @keyup.enter="deleteAccount"
            class="mt-1 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
          />
          <p v-if="deleteError" class="mt-3 text-[11px] font-medium text-rose-400">{{ deleteError }}</p>
        </div>

        <div class="mt-4 flex gap-2">
          <button
            @click="deleteAccount"
            :disabled="deletingAccount"
            class="flex-1 rounded-lg bg-rose-600 py-2.5 text-xs font-bold text-white transition hover:bg-rose-500 disabled:opacity-60"
          >
            {{ deletingAccount ? 'O\'chirilmoqda…' : 'Akkauntni o\'chirish' }}
          </button>
          <button
            @click="showDeleteConfirm = false"
            class="flex-1 rounded-lg bg-white/5 py-2.5 text-xs font-semibold transition hover:bg-white/10"
          >
            Bekor qilish
          </button>
        </div>
      </div>
    </div>

    <!-- Chiqish tasdiqlash oynasi -->
    <div
      v-if="showLogoutConfirm"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      @click.self="showLogoutConfirm = false"
    >
      <div class="w-full max-w-sm rounded-2xl border border-white/10 bg-[#131c2e] p-6">
        <h3 class="text-sm font-bold">Chiqish</h3>
        <p class="mt-1 text-xs text-slate-400">Hisobingizdan chiqishni tasdiqlang</p>

        <div class="mt-4 flex gap-2">
          <button
            @click="confirmLogout"
            class="flex-1 rounded-lg bg-rose-600 py-2.5 text-xs font-bold text-white transition hover:bg-rose-500"
          >
            Chiqish
          </button>
          <button
            @click="showLogoutConfirm = false"
            class="flex-1 rounded-lg bg-white/5 py-2.5 text-xs font-semibold transition hover:bg-white/10"
          >
            Bekor qilish
          </button>
        </div>
      </div>
    </div>

    <!-- Parolni tiklash -->
    <div v-if="showForgotPassword" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" @click.self="showForgotPassword = false">
      <div class="w-full max-w-sm rounded-2xl border border-white/10 bg-[#131c2e] p-6 text-center">
        <h3 class="text-sm font-bold">Parolimni unutdim</h3>
        <p class="mt-2 text-xs leading-relaxed text-slate-400">Parolni tiklash uchun Telegram botdagi akkauntingizga murojaat qiling yoki administrator bilan bog'laning.</p>
        <a :href="botUrl" target="_blank" class="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-sky-400 py-2.5 text-xs font-bold text-slate-900">
          <Icon name="send" class="h-4 w-4" /> Botni ochish
        </a>
        <button @click="showForgotPassword = false" class="mt-2 w-full rounded-lg bg-white/5 py-2.5 text-xs font-semibold">Yopish</button>
      </div>
    </div>

    <!-- Oylik maqsad oynasi -->
    <div v-if="showGoal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" @click.self="showGoal = false">
      <div class="w-full max-w-sm rounded-2xl border border-white/10 bg-[#131c2e] p-6">
        <h3 class="text-sm font-bold">Oylik sof foyda maqsadi</h3>
        <label class="mt-4 block text-[11px] font-semibold text-slate-200">Maqsad summasi (so'm)</label>
        <input
          v-model="goalDraft"
          type="text"
          inputmode="numeric"
          placeholder="5000000"
          @keyup.enter="saveGoal"
          class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400"
        />
        <div class="mt-4 flex gap-2">
          <button @click="saveGoal" class="flex-1 rounded-lg bg-amber-400 py-2.5 text-xs font-bold text-slate-900">Saqlash</button>
          <button @click="showGoal = false" class="flex-1 rounded-lg bg-white/5 py-2.5 text-xs font-semibold">Bekor qilish</button>
        </div>
      </div>
    </div>
  </div>
</template>