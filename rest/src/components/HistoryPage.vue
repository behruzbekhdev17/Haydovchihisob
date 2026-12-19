<script setup>
import { ref, watch, computed, onMounted, onUnmounted } from 'vue'
import Icon from './Icon.vue'
import { useDriver } from '../composables/useDriver.js'

const props = defineProps({ carId: Number })
const emit = defineEmits(['select', 'goCars'])

const { cars, activeCar, summary, carHistory } = useDriver()

const selectedId = computed(() => props.carId ?? activeCar.value?.id ?? null)
const selected = computed(() => cars.value.find((c) => c.id === selectedId.value) ?? null)

const items = ref([])
const loading = ref(false)
const error = ref('')

const fmt = (n) => String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
const typeLabel = { taksi: 'Taksi', benzin: 'Benzin', gaz: 'Gaz', moy: 'Moy' }
const months = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']

const pad = (n) => String(n).padStart(2, '0')
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const timeOf = (iso) => {
  const d = new Date(iso)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const dayLabel = (key) => {
  const [y, m, d] = key.split('-').map(Number)
  const now = new Date()
  if (key === dayKey(now)) return 'Bugun'
  const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  if (key === dayKey(yest)) return 'Kecha'
  return `${d}-${months[m - 1]}${y !== now.getFullYear() ? ' ' + y : ''}`
}

// Sanalar bo'yicha guruhlash (yangisi tepada)
const groups = computed(() => {
  const map = new Map()
  for (const it of items.value) {
    const k = dayKey(new Date(it.at))
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(it)
  }
  return [...map].map(([key, list]) => ({ key, label: dayLabel(key), list }))
})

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
// Bot orqali yozuv qo'shilsa (summary yangilanadi) tarix ham darrov yangilanadi
watch(() => [summary.value?.income, summary.value?.expense, selected.value?.current_km], () => load(true))

let timer
onMounted(() => {
  load()
  timer = setInterval(() => load(true), 15000)
})
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <div class="relative">
    <div class="mt-5 flex items-center justify-between">
      <h2 class="text-base font-bold">Mashina tarixi</h2>
      <span v-if="selected" class="text-[11px] text-slate-400">{{ selected.year ? selected.year + ' yil · ' : '' }}{{ fmt(selected.current_km) }} km</span>
    </div>

    <div v-if="!cars.length" class="mt-4 rounded-2xl border border-white/5 bg-[#111b2d] p-8 text-center text-xs text-slate-400">
      Tarix mashinaga bog'langan. Avval mashina qo'shing.
      <button @click="emit('goCars')" class="mt-3 block w-full rounded-lg bg-amber-400 py-2.5 font-bold text-slate-900">
        Mashina qo'shish
      </button>
    </div>

    <template v-else>
      <div class="mt-3 flex flex-wrap gap-2">
        <button
          v-for="c in cars"
          :key="c.id"
          @click="emit('select', c.id)"
          :class="[
            'rounded-lg px-3 py-1.5 text-[11px] font-semibold transition',
            c.id === selectedId ? 'bg-amber-400 text-slate-900' : 'bg-white/5 text-slate-300 hover:bg-white/10',
          ]"
        >
          {{ c.name }}<span v-if="c.year"> · {{ c.year }} yil</span><span v-if="c.is_active"> ✓</span>
        </button>
      </div>

      <div v-if="selected" class="mt-3 grid grid-cols-3 gap-2 text-center">
        <div class="rounded-xl border border-white/5 bg-[#111b2d] py-2.5">
          <div class="text-[10px] text-slate-400">Jami daromad</div>
          <div class="text-xs font-bold text-emerald-400">{{ fmt(selected.income) }}</div>
        </div>
        <div class="rounded-xl border border-white/5 bg-[#111b2d] py-2.5">
          <div class="text-[10px] text-slate-400">Jami xarajat</div>
          <div class="text-xs font-bold text-rose-400">{{ fmt(selected.expense) }}</div>
        </div>
        <div class="rounded-xl border border-white/5 bg-[#111b2d] py-2.5">
          <div class="text-[10px] text-slate-400">Sof foyda</div>
          <div :class="['text-xs font-bold', selected.profit < 0 ? 'text-rose-400' : 'text-white']">
            {{ selected.profit < 0 ? '−' : '' }}{{ fmt(selected.profit) }}
          </div>
        </div>
      </div>

      <p v-if="error" class="mt-3 text-[11px] font-medium text-rose-400">{{ error }}</p>
      <p v-if="loading" class="mt-6 text-center text-xs text-slate-500">Yuklanmoqda…</p>
      <div
        v-else-if="!items.length"
        class="mt-4 rounded-2xl border border-white/5 bg-[#111b2d] p-8 text-center text-xs text-slate-400"
      >
        Bu mashinada hali tarix yo'q.
      </div>

      <div v-for="g in groups" :key="g.key" class="mt-5">
        <div class="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{{ g.label }}</div>
        <div class="divide-y divide-white/5 rounded-2xl border border-white/5 bg-[#111b2d] px-3">
          <div v-for="it in g.list" :key="it.type + it.data.id" class="flex items-center gap-3 py-3">
            <!-- Yozuv: taksi / benzin / gaz / moy -->
            <template v-if="it.type === 'record'">
              <span
                :class="[
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
                  it.data.type === 'taksi' ? 'bg-emerald-400/15 text-emerald-400' : 'bg-rose-400/15 text-rose-400',
                ]"
              >
                <Icon :name="it.data.type === 'taksi' ? 'up' : it.data.type" class="h-4 w-4" />
              </span>
              <div class="flex-1">
                <div class="text-xs font-bold">{{ typeLabel[it.data.type] }}</div>
                <div class="text-[10px] text-slate-400">
                  {{ it.data.type === 'taksi' ? 'Daromad' : 'Xarajat' }} · {{ timeOf(it.at) }}
                </div>
              </div>
              <div :class="['text-xs font-bold', it.data.type === 'taksi' ? 'text-emerald-400' : 'text-rose-400']">
                {{ it.data.type === 'taksi' ? '+' : '−' }}{{ fmt(it.data.amount) }}
              </div>
            </template>

            <!-- Probeg: spidometr rasmi -->
            <template v-else>
              <a v-if="it.data.photo" :href="it.data.photo" target="_blank" class="shrink-0">
                <img :src="it.data.photo" alt="Spidometr" class="h-9 w-9 rounded-lg object-cover" />
              </a>
              <span v-else class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-amber-400">
                <Icon name="gauge" class="h-4 w-4" />
              </span>
              <div class="flex-1">
                <div class="text-xs font-bold">Probeg</div>
                <div class="text-[10px] text-slate-400">{{ it.data.label }} · {{ timeOf(it.at) }}</div>
              </div>
              <div class="text-xs font-bold text-amber-400">{{ fmt(it.data.km) }} km</div>
            </template>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
