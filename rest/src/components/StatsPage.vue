<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useDriver } from '../composables/useDriver.js'

const emit = defineEmits(['goCars'])
const { cars, activeCar, summary, carHistory } = useDriver()

/* ---------- holat ---------- */
const period = ref('week') // week | month | year
const periods = [
  { key: 'week', label: 'Hafta' },
  { key: 'month', label: 'Oy' },
  { key: 'year', label: 'Yil' },
]

const pickedId = ref(null)
const selectedId = computed(() => pickedId.value ?? activeCar.value?.id ?? null)

const items = ref([])
const loading = ref(false)
const error = ref('')

/* ---------- yordamchi ---------- */
const fmt = (n) => String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
const short = (n) => {
  const a = Math.abs(n)
  if (a >= 1_000_000) return (a / 1_000_000).toFixed(1).replace('.0', '') + ' mln'
  if (a >= 1000) return Math.round(a / 1000) + ' ming'
  return String(a)
}
const pad = (n) => String(n).padStart(2, '0')
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
const weekDays = ['Yak', 'Du', 'Se', 'Chor', 'Pay', 'Ju', 'Shan']
const monthNames = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek']

const typeInfo = {
  taksi: { label: 'Taksi', color: 'bg-emerald-400' },
  benzin: { label: 'Benzin', color: 'bg-rose-400' },
  gaz: { label: 'Gaz', color: 'bg-sky-400' },
  moy: { label: 'Moy', color: 'bg-amber-400' },
  wash: { label: 'Mashina yuvish', color: 'bg-cyan-400' },
  repair: { label: "Ta'mirlash", color: 'bg-orange-400' },
  food: { label: 'Ovqat', color: 'bg-pink-400' },
  parking: { label: 'Parkovka', color: 'bg-violet-400' },
  toll: { label: "To'lovli yo'l", color: 'bg-indigo-400' },
  parts: { label: 'Ehtiyot qismlar', color: 'bg-lime-400' },
}

/* ---------- ustunlar (bucket) ---------- */
const buckets = computed(() => {
  const now = new Date()
  const list = []
  if (period.value === 'year') {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      list.push({ key: monthKey(d), label: monthNames[d.getMonth()], income: 0, expense: 0 })
    }
  } else {
    const n = period.value === 'week' ? 7 : 30
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
      list.push({
        key: dayKey(d),
        label: period.value === 'week' ? weekDays[d.getDay()] : String(d.getDate()),
        income: 0,
        expense: 0,
      })
    }
  }
  return list
})

const stats = computed(() => {
  const map = new Map(buckets.value.map((b) => [b.key, { ...b }]))
  const cats = { taksi: 0, benzin: 0, gaz: 0, moy: 0, wash: 0, repair: 0, food: 0, parking: 0, toll: 0, parts: 0 }
  const keyOf = period.value === 'year' ? monthKey : dayKey

  for (const it of items.value) {
    if (it.type !== 'record') continue
    const b = map.get(keyOf(new Date(it.at)))
    if (!b) continue // tanlangan davrdan tashqarida
    const amount = Number(it.data.amount) || 0
    if (it.data.type === 'taksi') b.income += amount
    else b.expense += amount
    if (it.data.type in cats) cats[it.data.type] += amount
  }

  const rows = [...map.values()]
  const income = rows.reduce((s, b) => s + b.income, 0)
  const expense = rows.reduce((s, b) => s + b.expense, 0)
  return { rows, income, expense, profit: income - expense, cats }
})

const maxBar = computed(() => Math.max(1, ...stats.value.rows.flatMap((b) => [b.income, b.expense])))
const barH = (v) => (v > 0 ? Math.max(4, Math.round((v / maxBar.value) * 100)) : 0)

const categories = computed(() => {
  const c = stats.value.cats
  const total = Object.values(c).reduce((s, v) => s + v, 0) || 1
  return Object.entries(c).map(([key, value]) => ({
    key,
    value,
    pct: Math.round((value / total) * 100),
    ...typeInfo[key],
  }))
})

const periodTitle = computed(
  () => ({ week: 'Oxirgi 7 kun', month: 'Oxirgi 30 kun', year: 'Oxirgi 12 oy' })[period.value],
)
const avgLabel = computed(() => (period.value === 'year' ? 'Oyiga o\'rtacha foyda' : 'Kuniga o\'rtacha foyda'))
const avgProfit = computed(() => stats.value.profit / stats.value.rows.length)

/* ---------- yuklash ---------- */
const load = async (silent = false) => {
  if (!selectedId.value) {
    items.value = []
    return
  }
  if (!silent) loading.value = true
  try {
    items.value = await carHistory(selectedId.value)
    error.value = ''
  } catch (e) {
    if (e.status !== 401 && e.status !== 403) error.value = e.message
  } finally {
    loading.value = false
  }
}

watch(selectedId, () => load())
// Bot orqali yozuv qo'shilsa statistika ham yangilanadi
watch(() => [summary.value?.income, summary.value?.expense], () => load(true))

let timer
onMounted(() => {
  load()
  timer = setInterval(() => load(true), 30000)
})
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <div class="relative">
    <div class="mt-5 flex items-center justify-between gap-3">
      <h2 class="shrink-0 text-base font-bold">Statistika</h2>
      <span class="text-right text-[11px] text-slate-400">{{ periodTitle }}</span>
    </div>

    <div v-if="!cars.length" class="mt-4 rounded-2xl border border-white/5 bg-[#111b2d] p-8 text-center text-xs text-slate-400">
      Statistika mashinaga bog'langan. Avval mashina qo'shing.
      <button @click="emit('goCars')" class="mt-3 block w-full rounded-lg bg-amber-400 py-2.5 font-bold text-slate-900">
        Mashina qo'shish
      </button>
    </div>

    <template v-else>
      <!-- Davr tanlash -->
      <div class="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-[#111b2d] p-1">
        <button
          v-for="p in periods"
          :key="p.key"
          @click="period = p.key"
          :class="[
            'rounded-lg py-2 text-xs font-semibold transition',
            period === p.key ? 'bg-amber-400 text-slate-900' : 'text-slate-300 hover:bg-white/5',
          ]"
        >
          {{ p.label }}
        </button>
      </div>

      <!-- Mashina tanlash -->
      <div v-if="cars.length > 1" class="mt-3 flex flex-wrap gap-2">
        <button
          v-for="c in cars"
          :key="c.id"
          @click="pickedId = c.id"
          :class="[
            'rounded-lg px-3 py-1.5 text-[11px] font-semibold transition',
            c.id === selectedId ? 'bg-amber-400 text-slate-900' : 'bg-white/5 text-slate-300 hover:bg-white/10',
          ]"
        >
          {{ c.name }}
        </button>
      </div>

      <p v-if="error" class="mt-3 text-[11px] font-medium text-rose-400">{{ error }}</p>
      <p v-if="loading" class="mt-6 text-center text-xs text-slate-500">Yuklanmoqda…</p>

      <template v-else>
        <!-- Sof foyda -->
        <div class="mt-4 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 p-3 text-slate-900 sm:rounded-3xl sm:p-4 md:p-5">
          <div class="text-xs font-medium text-slate-800/80">Sof foyda · {{ periodTitle.toLowerCase() }}</div>
          <div class="mt-2 flex min-w-0 items-baseline gap-2">
            <span class="min-w-0 break-all text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
              {{ stats.profit < 0 ? '−' : '' }}{{ fmt(stats.profit) }}
            </span>
            <span class="shrink-0 text-xs font-semibold sm:text-sm">so'm</span>
          </div>
          <div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5">
            <div class="min-w-0 rounded-xl bg-amber-700/20 px-2.5 py-2 sm:px-3">
              <div class="text-[10px] font-medium text-slate-800/70">Daromad</div>
              <div class="break-words text-xs font-bold sm:text-sm">{{ fmt(stats.income) }}</div>
            </div>
            <div class="min-w-0 rounded-xl bg-amber-700/20 px-2.5 py-2 sm:px-3">
              <div class="text-[10px] font-medium text-slate-800/70">Xarajat</div>
              <div class="break-words text-xs font-bold sm:text-sm">{{ fmt(stats.expense) }}</div>
            </div>
            <div class="col-span-2 min-w-0 rounded-xl bg-amber-700/20 px-2.5 py-2 sm:col-span-1 sm:px-3">
              <div class="text-[10px] font-medium text-slate-800/70">{{ avgLabel }}</div>
              <div class="break-words text-xs font-bold sm:text-sm">{{ avgProfit < 0 ? '−' : '' }}{{ fmt(avgProfit) }}</div>
            </div>
          </div>
        </div>

        <div class="mt-5 grid min-w-0 gap-5 lg:grid-cols-[1.6fr_1fr]">
          <!-- Grafik -->
          <div class="min-w-0 rounded-2xl border border-white/5 bg-[#111b2d] p-3 sm:p-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="text-sm font-bold">Daromad va xarajat</h3>
              <div class="flex items-center gap-2 text-[10px] text-slate-400 sm:gap-3">
                <span class="flex items-center gap-1"><i class="h-2 w-2 rounded-full bg-emerald-400"></i> Daromad</span>
                <span class="flex items-center gap-1"><i class="h-2 w-2 rounded-full bg-rose-400"></i> Xarajat</span>
              </div>
            </div>

            <div class="mt-4 overflow-x-auto overflow-y-hidden pb-1">
              <div
                class="flex h-44 items-end gap-1"
                :style="{ minWidth: period === 'month' ? '600px' : period === 'year' ? '480px' : '0' }"
              >
                <div
                  v-for="(b, i) in stats.rows"
                  :key="b.key"
                  class="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                >
                  <div class="flex h-full w-full items-end justify-center gap-px">
                    <div class="w-full max-w-[10px] rounded-t bg-emerald-400" :style="{ height: barH(b.income) + '%' }"></div>
                    <div class="w-full max-w-[10px] rounded-t bg-rose-400" :style="{ height: barH(b.expense) + '%' }"></div>
                  </div>
                  <div
                    class="pointer-events-none absolute -top-1 z-10 hidden -translate-y-full whitespace-nowrap rounded-lg border border-white/10 bg-[#0d1626] px-2 py-1 text-[10px] group-hover:block"
                  >
                    <div class="font-semibold">{{ b.label }}</div>
                    <div class="text-emerald-400">+{{ fmt(b.income) }}</div>
                    <div class="text-rose-400">−{{ fmt(b.expense) }}</div>
                  </div>
                  <span
                    :class="[
                      'mt-1.5 h-3 text-[9px] text-slate-500',
                      period === 'month' && i % 5 !== 0 ? 'invisible' : '',
                    ]"
                  >
                    {{ b.label }}
                  </span>
                </div>
              </div>
            </div>
            <p class="mt-2 text-[10px] text-slate-500">Eng baland ustun: {{ short(maxBar) }} so'm</p>
          </div>

          <!-- Kategoriyalar -->
          <div class="min-w-0 rounded-2xl border border-white/5 bg-[#111b2d] p-3 sm:p-4">
            <h3 class="text-sm font-bold">Kategoriyalar bo'yicha</h3>
            <div class="mt-3 space-y-3.5">
              <div v-for="c in categories" :key="c.key">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold">{{ c.label }}</span>
                  <span class="text-slate-400">{{ fmt(c.value) }} · {{ c.pct }}%</span>
                </div>
                <div class="mt-1.5 h-2 overflow-hidden rounded-full bg-white/5">
                  <div :class="['h-full rounded-full transition-all', c.color]" :style="{ width: c.pct + '%' }"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </template>
  </div>
</template>