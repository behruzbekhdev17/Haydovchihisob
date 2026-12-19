<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import Icon from './Icon.vue'
import MileageCard from './MileageCard.vue'
import { api, errText, BOT_URL } from '../api.js'

defineProps({ username: String })
const emit = defineEmits(['logout'])

/* ---------- yordamchi funksiyalar ---------- */
const pad = (n) => String(n).padStart(2, '0')
const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const fmt = (n) => String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

const months = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']
const now = new Date()
const todayText = `Bugun, ${now.getDate()}-${months[now.getMonth()]}`
const today = ref(dateKey())

/* ---------- navigatsiya ---------- */
const tab = ref('home')
const nav = [
  { key: 'home', label: 'Bosh sahifa', short: 'Bosh sahifa', icon: 'home' },
  { key: 'history', label: 'Mashina tarixi', short: 'Tarix', icon: 'clock' },
  { key: 'profile', label: 'Profil', short: 'Profil', icon: 'user' },
]

const types = [
  { key: 'taksi', label: 'Taksi', income: true },
  { key: 'benzin', label: 'Benzin' },
  { key: 'gaz', label: 'Gaz' },
  { key: 'moy', label: 'Moy' },
]
const typeLabel = (key) => types.find((t) => t.key === key)?.label ?? key

/* ---------- serverdan ma'lumot (bot yozganlari ham shu yerda ko'rinadi) ---------- */
const records = ref([])
const allTrips = ref([])
const apiError = ref('')
const saving = ref(false)

const normTrip = (t) => ({
  id: t.id,
  date: dateKey(new Date(t.started_at)),
  startedAt: t.started_at,
  startKm: t.start_km,
  endKm: t.end_km,
  distance: t.distance ?? 0,
  startPhoto: t.start_photo,
  endPhoto: t.end_photo,
})

const loadAll = async () => {
  try {
    const [r, t] = await Promise.all([api.get('/records/'), api.get('/trips/')])
    records.value = r.data
    allTrips.value = t.data.map(normTrip)
    today.value = dateKey()
    apiError.value = ''
  } catch (e) {
    if (e.response?.status !== 401) apiError.value = errText(e, "Serverdan ma'lumot olib bo'lmadi")
  }
}

let timer
onMounted(() => {
  loadAll()
  timer = setInterval(loadAll, 15000) // botdan yozilgan ma'lumot 15 soniyada ko'rinadi
})
onUnmounted(() => clearInterval(timer))

/* ---------- hisob-kitob ---------- */
const todayRecords = computed(() => records.value.filter((r) => r.date === today.value).sort((a, b) => b.id - a.id))
const income = computed(() => todayRecords.value.filter((r) => r.type === 'taksi').reduce((s, r) => s + r.amount, 0))
const expense = computed(() => todayRecords.value.filter((r) => r.type !== 'taksi').reduce((s, r) => s + r.amount, 0))
const profit = computed(() => income.value - expense.value)

/* ---------- yozish oynasi ---------- */
const showAdd = ref(false)
const addType = ref('taksi')
const addAmount = ref('')
const openAdd = (type = 'taksi') => {
  addType.value = type
  addAmount.value = ''
  showAdd.value = true
}
const submitAdd = async () => {
  const amount = parseInt(String(addAmount.value).replace(/\D/g, ''), 10)
  if (!amount || saving.value) return
  saving.value = true
  try {
    const { data } = await api.post('/records/', { type: addType.value, amount })
    records.value.unshift(data)
    showAdd.value = false
  } catch (e) {
    apiError.value = errText(e, "Yozib bo'lmadi, qayta urinib ko'ring")
    showAdd.value = false
  } finally {
    saving.value = false
  }
}

/* ---------- mashina probegi ---------- */
const trips = computed(() => allTrips.value.filter((t) => t.endKm != null))
const activeTrip = computed(() => allTrips.value.find((t) => t.endKm == null) ?? null)
const lastTrip = computed(() => trips.value[0] ?? null)
const todayKm = computed(() => trips.value.filter((t) => t.date === today.value).reduce((s, t) => s + t.distance, 0))

const toBlob = async (dataUrl) => (await fetch(dataUrl)).blob()

const startTrip = async ({ km, photo }) => {
  try {
    const fd = new FormData()
    fd.append('start_km', km)
    fd.append('start_photo', await toBlob(photo), 'start.jpg')
    const { data } = await api.post('/trips/', fd)
    allTrips.value.unshift(normTrip(data))
  } catch (e) {
    apiError.value = errText(e, "Yo'lni boshlab bo'lmadi")
  }
}

const finishTrip = async ({ km, photo }) => {
  const a = activeTrip.value
  if (!a) return
  try {
    const fd = new FormData()
    fd.append('end_km', km)
    fd.append('end_photo', await toBlob(photo), 'end.jpg')
    const { data } = await api.post(`/trips/${a.id}/finish/`, fd)
    const i = allTrips.value.findIndex((t) => t.id === a.id)
    if (i !== -1) allTrips.value[i] = normTrip(data)
  } catch (e) {
    apiError.value = errText(e, "Yo'lni tugatib bo'lmadi")
  }
}
</script>

<template>
  <div class="min-h-screen bg-[#0a101c] font-sans text-white md:flex">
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
          @click="tab = item.key"
          :class="[
            'items-center gap-3 text-sm font-medium transition md:h-9 md:w-9 md:justify-center md:rounded-full lg:h-auto lg:w-auto lg:justify-start lg:rounded-xl lg:px-3 lg:py-2.5',
            item.key === 'profile' ? 'hidden lg:flex' : 'flex',
            tab === item.key ? 'bg-amber-400/15 text-amber-400' : 'text-slate-400 hover:bg-white/5 hover:text-white',
          ]"
        >
          <Icon :name="item.icon" class="h-4 w-4" />
          <span class="hidden lg:inline">{{ item.label }}</span>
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
          @click="emit('logout')"
          class="hidden w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white lg:flex"
        >
          <Icon name="logout" class="h-4 w-4" />
          Chiqish
        </button>
      </div>
    </aside>

    <!-- ================= ASOSIY QISM ================= -->
    <main class="relative min-w-0 flex-1 px-4 pb-28 pt-4 md:px-6 md:pb-8 md:pt-6 lg:px-8">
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
        <button @click="tab = 'history'" class="flex h-9 w-9 items-center justify-center rounded-full bg-[#131c2e] text-amber-400">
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
            @click="tab = 'history'"
            class="hidden items-center gap-2 rounded-xl border border-white/5 bg-[#131c2e] px-4 py-2 text-xs font-semibold lg:flex"
          >
            <Icon name="car" class="h-4 w-4" />
            Mening mashinam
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

      <div v-if="apiError" class="relative mt-4 rounded-xl border border-rose-400/20 bg-rose-400/10 px-3 py-2.5 text-xs font-semibold text-rose-400">{{ apiError }}</div>

      <!-- ============ BOSH SAHIFA ============ -->
      <template v-if="tab === 'home'">
        <div class="relative mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-3 py-2.5 text-xs font-semibold text-emerald-400">
          <Icon name="check" class="h-4 w-4" />
          Ro'yxatdan o'tdingiz. Xush kelibsiz!
        </div>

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

            <!-- Tezkor yozish -->
            <div>
              <div class="flex items-center justify-between">
                <h2 class="text-sm font-bold">Tezkor yozish</h2>
                <span class="text-[11px] text-slate-400">Telegram bot orqali</span>
              </div>
              <div class="mt-3 grid grid-cols-4 gap-2.5">
                <button
                  v-for="t in types"
                  :key="t.key"
                  @click="openAdd(t.key)"
                  class="flex flex-col items-center gap-2 rounded-2xl border border-white/5 bg-[#111b2d] py-3 text-[11px] font-semibold transition hover:border-amber-400/40"
                >
                  <span class="flex h-9 w-9 items-center justify-center rounded-full bg-amber-400/15 text-amber-400">
                    <Icon :name="t.key" class="h-4 w-4" />
                  </span>
                  {{ t.label }}
                </button>
              </div>
            </div>

            <!-- Mashina probegi -->
            <MileageCard
              :active-trip="activeTrip"
              :last-trip="lastTrip"
              :today-km="todayKm"
              @start="startTrip"
              @finish="finishTrip"
            />

            <!-- To'liq tarix (noutbuk) -->
            <button
              @click="tab = 'history'"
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
                <h2 class="text-sm font-bold">Bugungi tarix</h2>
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
                Botda tugmani bosing va ayting: «benzin 30 ming so'm».
              </p>
              <a
                :href="BOT_URL"
                target="_blank"
                class="mt-3 flex items-center justify-center gap-2 rounded-lg bg-sky-400 py-2.5 text-xs font-bold text-slate-900 transition hover:bg-sky-300"
              >
                <Icon name="send" class="h-4 w-4" />
                Botni ochish
              </a>
            </div>
          </div>
        </div>
      </template>

      <!-- ============ MASHINA TARIXI ============ -->
      <template v-else-if="tab === 'history'">
        <h2 class="relative mt-5 text-base font-bold">Mashina tarixi</h2>

        <div v-if="!trips.length" class="relative mt-4 rounded-2xl border border-white/5 bg-[#111b2d] p-8 text-center text-xs text-slate-400">
          Hali yo'l yozilmagan. Bosh sahifada «Yo'lni boshlash» tugmasini bosing.
        </div>

        <div class="relative mt-4 grid gap-3 md:grid-cols-2">
          <div v-for="t in trips" :key="t.id" class="rounded-2xl border border-white/5 bg-[#111b2d] p-3">
            <div class="flex items-center justify-between text-xs">
              <span class="text-slate-400">{{ t.date }}</span>
              <span class="font-bold text-amber-400">{{ fmt(t.distance) }} km</span>
            </div>
            <div class="mt-3 grid grid-cols-2 gap-2">
              <div>
                <img :src="t.startPhoto" alt="Oldin" class="h-28 w-full rounded-lg object-cover" />
                <div class="mt-1 text-[10px] text-slate-400">Oldin · {{ fmt(t.startKm) }} km</div>
              </div>
              <div>
                <img :src="t.endPhoto" alt="Keyin" class="h-28 w-full rounded-lg object-cover" />
                <div class="mt-1 text-[10px] text-slate-400">Keyin · {{ fmt(t.endKm) }} km</div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- ============ PROFIL ============ -->
      <template v-else>
        <div class="relative mx-auto mt-10 max-w-sm rounded-2xl border border-white/5 bg-[#111b2d] p-6 text-center">
          <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-400 text-slate-900">
            <Icon name="user" class="h-8 w-8" />
          </div>
          <div class="mt-3 text-sm font-bold">{{ username }}</div>
          <div class="text-[11px] text-slate-400">Haydovchi</div>
          <button
            @click="emit('logout')"
            class="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-white/5 py-2.5 text-xs font-semibold hover:bg-white/10"
          >
            <Icon name="logout" class="h-4 w-4" />
            Chiqish
          </button>
        </div>
      </template>
    </main>

    <!-- Suzuvchi "Yozish" tugmasi (telefon) -->
    <button
      v-if="tab === 'home'"
      @click="openAdd()"
      class="fixed bottom-20 right-4 z-30 flex items-center gap-2 rounded-full bg-amber-400 px-5 py-3 text-xs font-bold text-slate-900 shadow-[0_10px_30px_-5px_rgba(251,191,36,0.6)] md:hidden"
    >
      <Icon name="send" class="h-4 w-4" />
      Yozish
    </button>

    <!-- Pastki menyu (telefon) -->
    <nav class="fixed inset-x-0 bottom-0 z-30 flex border-t border-white/5 bg-[#0d1524]/95 backdrop-blur md:hidden">
      <button
        v-for="item in nav"
        :key="item.key"
        @click="tab = item.key"
        :class="[
          'flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-semibold',
          tab === item.key ? 'text-amber-400' : 'text-slate-400',
        ]"
      >
        <Icon :name="item.icon" class="h-5 w-5" />
        {{ item.short }}
      </button>
    </nav>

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

        <button
          @click="submitAdd"
          class="mt-5 w-full rounded-lg bg-amber-400 py-2.5 text-xs font-bold text-slate-900 hover:bg-amber-300"
        >
          Saqlash
        </button>
      </div>
    </div>
  </div>
</template>
