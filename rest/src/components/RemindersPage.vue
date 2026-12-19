<script setup>
import { ref, computed, onMounted } from 'vue'
import Icon from './Icon.vue'
import { useDriver } from '../composables/useDriver.js'

const emit = defineEmits(['go-cars'])
const {
  activeCar, reminders, remindersLoaded, refreshReminders,
  markService, removeServiceLog, addDocument, removeDocument,
} = useDriver()

/* ---------- yordamchilar ---------- */
const fmt = (n) => String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
const fmtDate = (iso) => {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  return `${d}.${m}.${y}`
}
// Mahalliy sana (toISOString UTC bo'lgani uchun tunda sana adashadi)
const isoToday = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const STYLE = {
  overdue: { chip: 'bg-rose-400/15 text-rose-400', text: 'text-rose-400', icon: 'alert' },
  soon: { chip: 'bg-amber-400/15 text-amber-400', text: 'text-amber-400', icon: 'alert' },
  ok: { chip: 'bg-emerald-400/15 text-emerald-400', text: 'text-emerald-400', icon: 'check' },
  info: { chip: 'bg-sky-400/15 text-sky-400', text: 'text-slate-400', icon: 'check' },
}

const partLeft = (p) => {
  const bits = []
  if (p.km_left !== null) bits.push(p.km_left <= 0 ? `${fmt(p.km_left)} km o'tib ketgan` : `${fmt(p.km_left)} km qoldi`)
  if (p.days_left !== null) bits.push(p.days_left <= 0 ? `${fmt(p.days_left)} kun o'tib ketgan` : `${fmt(p.days_left)} kun qoldi`)
  return bits.join(' · ')
}
const docLeft = (d) =>
  d.days_left < 0 ? `${fmt(d.days_left)} kun oldin tugagan` : d.days_left === 0 ? 'bugun tugaydi' : `${fmt(d.days_left)} kun qoldi`

const intervalText = (p) => {
  const bits = []
  if (p.interval_km) bits.push(`${fmt(p.interval_km)} km`)
  if (p.interval_months) bits.push(`${p.interval_months} oy`)
  return bits.length ? `Har ${bits.join(' yoki ')}` : "Muddat belgilanmagan (faqat tarixga yoziladi)"
}

/* ---------- ma'lumot ---------- */
const parts = computed(() => reminders.value?.parts ?? [])
const tracked = computed(() => parts.value.filter((p) => p.status !== 'unknown'))
const untracked = computed(() => parts.value.filter((p) => p.status === 'unknown'))
const documents = computed(() => reminders.value?.documents ?? [])
const counts = computed(() => reminders.value?.counts ?? { overdue: 0, soon: 0 })

const showAllParts = ref(false)
const pageError = ref('')
const confirmKey = ref('') // 'p<logId>' yoki 'd<docId>': o'chirishni tasdiqlash

const removeLog = async (logId) => {
  pageError.value = ''
  try {
    await removeServiceLog(logId)
  } catch (e) {
    pageError.value = e.message
  } finally {
    confirmKey.value = ''
  }
}
const removeDoc = async (id) => {
  pageError.value = ''
  try {
    await removeDocument(id)
  } catch (e) {
    pageError.value = e.message
  } finally {
    confirmKey.value = ''
  }
}

/* ---------- "Almashtirdim" oynasi ---------- */
const showService = ref(false)
const search = ref('')
const category = ref('all')
const selected = ref(null)
const svcKm = ref('')
const svcDate = ref('')
const svcError = ref('')
const svcSaving = ref(false)
const today = ref(isoToday())

const categories = computed(() => {
  const seen = new Map()
  for (const p of parts.value) if (!seen.has(p.category)) seen.set(p.category, p.category_label)
  return [...seen].map(([key, label]) => ({ key, label }))
})
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return parts.value.filter(
    (p) => (category.value === 'all' || p.category === category.value) && (!q || p.name.toLowerCase().includes(q)),
  )
})
const selectedPart = computed(() => parts.value.find((p) => p.part === selected.value) ?? null)

const chip = (on) => [
  'shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition',
  on ? 'bg-amber-400 text-slate-900' : 'bg-white/5 text-slate-300 hover:bg-white/10',
]

const openService = (partId = null) => {
  if (!activeCar.value) return emit('go-cars')
  search.value = ''
  category.value = 'all'
  selected.value = partId
  svcKm.value = String(activeCar.value.current_km)
  today.value = isoToday()
  svcDate.value = today.value
  svcError.value = ''
  showService.value = true
}

const submitService = async () => {
  const km = parseInt(String(svcKm.value).replace(/\D/g, ''), 10)
  if (!selected.value) return (svcError.value = 'Qismni tanlang')
  if (!km) return (svcError.value = 'Probegni kiriting')
  svcSaving.value = true
  svcError.value = ''
  try {
    await markService(activeCar.value.id, { part: selected.value, km, date: svcDate.value || undefined })
    showService.value = false
  } catch (e) {
    svcError.value = e.message
  } finally {
    svcSaving.value = false
  }
}

/* ---------- "Hujjat" oynasi ---------- */
const DOC_KINDS = [
  { key: 'osago', label: "OSAGO sug'urta" },
  { key: 'inspection', label: "Texnik ko'rik" },
  { key: 'license', label: 'Haydovchilik guvohnomasi' },
  { key: 'taxi_permit', label: 'Taksi litsenziyasi' },
  { key: 'tinting', label: 'Tonirovka ruxsati' },
  { key: 'other', label: 'Boshqa hujjat' },
]
const showDoc = ref(false)
const docKind = ref('osago')
const docTitle = ref('')
const docDate = ref('')
const docError = ref('')
const docSaving = ref(false)

const openDoc = () => {
  docKind.value = 'osago'
  docTitle.value = ''
  docDate.value = ''
  docError.value = ''
  showDoc.value = true
}

const submitDoc = async () => {
  if (docKind.value === 'other' && !docTitle.value.trim()) return (docError.value = 'Hujjat nomini yozing')
  if (!docDate.value) return (docError.value = 'Tugash sanasini tanlang')
  docSaving.value = true
  docError.value = ''
  try {
    await addDocument({ kind: docKind.value, title: docTitle.value.trim(), expires_on: docDate.value })
    showDoc.value = false
  } catch (e) {
    docError.value = e.message
  } finally {
    docSaving.value = false
  }
}

onMounted(refreshReminders)
</script>

<template>
  <div class="relative mt-5 pb-6">
    <!-- Sarlavha -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-base font-bold">Eslatmalar</h2>
        <p v-if="activeCar" class="mt-0.5 text-[11px] text-slate-400">
          {{ activeCar.name }} · hozirgi probeg {{ fmt(activeCar.current_km) }} km
        </p>
      </div>
      <div class="flex gap-2">
        <button
          @click="openDoc"
          class="flex items-center gap-1.5 rounded-xl border border-white/5 bg-[#111b2d] px-3.5 py-2 text-xs font-semibold transition hover:bg-white/5"
        >
          <Icon name="doc" class="h-4 w-4 text-amber-400" />
          Hujjat
        </button>
        <button
          @click="openService()"
          class="flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-900 transition hover:bg-amber-300"
        >
          <Icon name="repair" class="h-4 w-4" />
          Almashtirdim
        </button>
      </div>
    </div>

    <p v-if="pageError" class="mt-3 text-[11px] font-medium text-rose-400">{{ pageError }}</p>

    <button
      v-if="!activeCar"
      @click="emit('go-cars')"
      class="mt-4 flex w-full items-center justify-between gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2.5 text-left text-xs font-semibold text-amber-300"
    >
      <span class="flex items-center gap-2"><Icon name="car" class="h-4 w-4" /> Qismlar eslatmasi uchun avval mashina qo'shing</span>
      <Icon name="chevron" class="h-4 w-4" />
    </button>

    <!-- Hisob -->
    <div class="mt-4 grid grid-cols-3 gap-2.5">
      <div class="rounded-2xl border border-white/5 bg-[#111b2d] p-3 text-center">
        <div class="text-lg font-extrabold text-rose-400">{{ counts.overdue }}</div>
        <div class="text-[10px] text-slate-400">Kechikkan</div>
      </div>
      <div class="rounded-2xl border border-white/5 bg-[#111b2d] p-3 text-center">
        <div class="text-lg font-extrabold text-amber-400">{{ counts.soon }}</div>
        <div class="text-[10px] text-slate-400">Yaqinlashgan</div>
      </div>
      <div class="rounded-2xl border border-white/5 bg-[#111b2d] p-3 text-center">
        <div class="text-lg font-extrabold">{{ tracked.length }}</div>
        <div class="text-[10px] text-slate-400">Kuzatuvda</div>
      </div>
    </div>

    <p v-if="!remindersLoaded" class="mt-6 text-center text-xs text-slate-500">Yuklanmoqda…</p>

    <template v-else>
      <!-- Mashina qismlari -->
      <h3 class="mt-6 text-sm font-bold">Mashina qismlari</h3>

      <div v-if="!tracked.length" class="mt-3 rounded-2xl border border-dashed border-white/10 p-6 text-center">
        <p class="text-[11px] leading-relaxed text-slate-400">
          Hali hech qaysi qism belgilanmagan. Oxirgi marta nimani, qachon va necha km da almashtirganingizni kiriting, keyingisini sayt o'zi hisoblab eslatadi.
        </p>
        <button
          @click="openService()"
          class="mt-3 rounded-lg bg-amber-400 px-4 py-2 text-[11px] font-bold text-slate-900 hover:bg-amber-300"
        >
          Birinchi qismni belgilash
        </button>
      </div>

      <div class="mt-3 space-y-2.5">
        <div
          v-for="p in tracked"
          :key="p.part"
          class="flex flex-wrap items-start gap-3 rounded-2xl border border-white/5 bg-[#111b2d] p-3.5"
        >
          <span :class="['flex h-9 w-9 shrink-0 items-center justify-center rounded-full', STYLE[p.status].chip]">
            <Icon :name="STYLE[p.status].icon" class="h-4 w-4" />
          </span>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span class="text-xs font-bold">{{ p.name }}</span>
              <span class="rounded-full bg-white/5 px-2 py-0.5 text-[9px] text-slate-400">{{ p.category_label }}</span>
            </div>
            <div :class="['mt-0.5 text-[11px] font-semibold', STYLE[p.status].text]">
              {{ partLeft(p) || 'Muddat belgilanmagan' }}
            </div>
            <div class="mt-0.5 text-[10px] text-slate-500">Oxirgi: {{ fmt(p.last_km) }} km · {{ fmtDate(p.last_date) }}</div>
          </div>

          <div class="flex w-full shrink-0 items-center gap-1.5 pl-12 sm:w-auto sm:pl-0">
            <template v-if="confirmKey === 'p' + p.log_id">
              <button @click="removeLog(p.log_id)" class="rounded-lg bg-rose-500 px-2.5 py-1.5 text-[10px] font-bold text-white">O'chirish</button>
              <button @click="confirmKey = ''" class="rounded-lg bg-white/5 px-2.5 py-1.5 text-[10px] font-semibold">Yo'q</button>
            </template>
            <template v-else>
              <button
                @click="openService(p.part)"
                class="rounded-lg bg-amber-400/15 px-2.5 py-1.5 text-[10px] font-bold text-amber-400 transition hover:bg-amber-400/25"
              >
                Almashtirdim
              </button>
              <button @click="confirmKey = 'p' + p.log_id" class="p-1.5 text-slate-500 transition hover:text-rose-400">
                <Icon name="trash" class="h-4 w-4" />
              </button>
            </template>
          </div>
        </div>
      </div>

      <!-- Belgilanmagan qismlar -->
      <div v-if="untracked.length" class="mt-4">
        <button
          v-if="tracked.length"
          @click="showAllParts = !showAllParts"
          class="flex w-full items-center justify-between rounded-xl border border-white/5 bg-[#111b2d] px-4 py-3 text-xs font-semibold"
        >
          <span class="flex items-center gap-2"><Icon name="plus" class="h-4 w-4 text-amber-400" /> Belgilanmagan qismlar ({{ untracked.length }})</span>
          <Icon name="chevron" :class="['h-4 w-4 text-slate-400 transition', showAllParts ? 'rotate-90' : '']" />
        </button>
        <div v-if="showAllParts || !tracked.length" class="mt-3 flex flex-wrap gap-2">
          <button
            v-for="p in untracked"
            :key="p.part"
            @click="openService(p.part)"
            class="flex items-center gap-1.5 rounded-full border border-white/5 bg-[#111b2d] px-3 py-1.5 text-[11px] font-semibold text-slate-300 transition hover:border-amber-400/40 hover:text-amber-400"
          >
            <Icon name="plus" class="h-3 w-3" />
            {{ p.name }}
          </button>
        </div>
      </div>

      <!-- Hujjatlar -->
      <h3 class="mt-7 text-sm font-bold">Hujjatlar</h3>

      <div v-if="!documents.length" class="mt-3 rounded-2xl border border-dashed border-white/10 p-6 text-center">
        <p class="text-[11px] leading-relaxed text-slate-400">
          OSAGO, texnik ko'rik yoki guvohnoma muddatini kiriting: tugashiga 30 kun qolganda eslataman.
        </p>
        <button
          @click="openDoc"
          class="mt-3 rounded-lg bg-amber-400 px-4 py-2 text-[11px] font-bold text-slate-900 hover:bg-amber-300"
        >
          Hujjat qo'shish
        </button>
      </div>

      <div class="mt-3 space-y-2.5">
        <div
          v-for="d in documents"
          :key="d.id"
          class="flex items-center gap-3 rounded-2xl border border-white/5 bg-[#111b2d] p-3.5"
        >
          <span :class="['flex h-9 w-9 shrink-0 items-center justify-center rounded-full', STYLE[d.status].chip]">
            <Icon name="doc" class="h-4 w-4" />
          </span>
          <div class="min-w-0 flex-1">
            <div class="truncate text-xs font-bold">{{ d.title }}</div>
            <div :class="['mt-0.5 text-[11px] font-semibold', STYLE[d.status].text]">{{ docLeft(d) }}</div>
            <div class="mt-0.5 flex items-center gap-1 text-[10px] text-slate-500">
              <Icon name="calendar" class="h-3 w-3" /> {{ fmtDate(d.expires_on) }}
            </div>
          </div>
          <div class="flex shrink-0 items-center gap-1.5">
            <template v-if="confirmKey === 'd' + d.id">
              <button @click="removeDoc(d.id)" class="rounded-lg bg-rose-500 px-2.5 py-1.5 text-[10px] font-bold text-white">O'chirish</button>
              <button @click="confirmKey = ''" class="rounded-lg bg-white/5 px-2.5 py-1.5 text-[10px] font-semibold">Yo'q</button>
            </template>
            <button v-else @click="confirmKey = 'd' + d.id" class="p-1.5 text-slate-500 transition hover:text-rose-400">
              <Icon name="trash" class="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </template>

    <!-- ======= Almashtirdim oynasi ======= -->
    <div
      v-if="showService"
      class="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center md:p-4"
      @click.self="showService = false"
    >
      <div class="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/10 bg-[#131c2e] p-5 md:rounded-3xl">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold">Nimani almashtirdingiz?</h3>
          <button @click="showService = false" class="text-slate-400 hover:text-white">
            <Icon name="close" class="h-5 w-5" />
          </button>
        </div>

        <input
          v-model="search"
          type="text"
          placeholder="Qidirish: moy, tormoz, svecha..."
          class="mt-4 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
        />

        <div class="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          <button :class="chip(category === 'all')" @click="category = 'all'">Hammasi</button>
          <button v-for="c in categories" :key="c.key" :class="chip(category === c.key)" @click="category = c.key">
            {{ c.label }}
          </button>
        </div>

        <div class="mt-3 grid max-h-52 grid-cols-2 gap-2 overflow-y-auto">
          <button
            v-for="p in filtered"
            :key="p.part"
            @click="selected = p.part"
            :class="[
              'rounded-lg px-2.5 py-2 text-left text-[11px] font-semibold transition',
              selected === p.part ? 'bg-amber-400 text-slate-900' : 'bg-white/5 text-slate-300 hover:bg-white/10',
            ]"
          >
            {{ p.name }}
          </button>
          <p v-if="!filtered.length" class="col-span-2 py-4 text-center text-[11px] text-slate-500">Hech narsa topilmadi</p>
        </div>

        <p v-if="selectedPart" class="mt-2 text-[10px] leading-relaxed text-slate-400">
          {{ selectedPart.description }} {{ intervalText(selectedPart) }}.
        </p>

        <label class="mt-4 block text-[11px] font-semibold text-slate-200">Necha km da almashtirdingiz?</label>
        <input
          v-model="svcKm"
          type="text"
          inputmode="numeric"
          placeholder="Masalan: 195000"
          class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
        />

        <label class="mt-4 block text-[11px] font-semibold text-slate-200">Sana</label>
        <input
          v-model="svcDate"
          type="date"
          :max="today"
          class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white outline-none [color-scheme:dark] focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
        />

        <p v-if="svcError" class="mt-3 text-[11px] font-medium text-rose-400">{{ svcError }}</p>

        <div class="mt-5 grid grid-cols-2 gap-2">
          <button @click="showService = false" class="rounded-lg bg-white/5 py-2.5 text-xs font-semibold hover:bg-white/10">Bekor qilish</button>
          <button
            @click="submitService"
            :disabled="svcSaving"
            class="rounded-lg bg-amber-400 py-2.5 text-xs font-bold text-slate-900 hover:bg-amber-300 disabled:opacity-60"
          >
            {{ svcSaving ? 'Saqlanmoqda…' : 'Saqlash' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ======= Hujjat oynasi ======= -->
    <div
      v-if="showDoc"
      class="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center md:p-4"
      @click.self="showDoc = false"
    >
      <div class="max-h-[92vh] w-full max-w-sm overflow-y-auto rounded-t-3xl border border-white/10 bg-[#131c2e] p-5 md:rounded-3xl">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold">Hujjat qo'shish</h3>
          <button @click="showDoc = false" class="text-slate-400 hover:text-white">
            <Icon name="close" class="h-5 w-5" />
          </button>
        </div>

        <div class="mt-4 flex flex-wrap gap-2">
          <button v-for="k in DOC_KINDS" :key="k.key" :class="chip(docKind === k.key)" @click="docKind = k.key">
            {{ k.label }}
          </button>
        </div>

        <template v-if="docKind === 'other'">
          <label class="mt-4 block text-[11px] font-semibold text-slate-200">Hujjat nomi</label>
          <input
            v-model="docTitle"
            type="text"
            maxlength="80"
            placeholder="Masalan: Tibbiy ko'rik"
            class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
          />
        </template>

        <label class="mt-4 block text-[11px] font-semibold text-slate-200">Amal qilish muddati tugaydigan sana</label>
        <input
          v-model="docDate"
          type="date"
          class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white outline-none [color-scheme:dark] focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
        />
        <p class="mt-2 text-[10px] text-slate-500">
          OSAGO, texnik ko'rik va tonirovka faol mashinaga bog'lanadi. Muddatiga 30 kun qolganda eslatiladi.
        </p>

        <p v-if="docError" class="mt-3 text-[11px] font-medium text-rose-400">{{ docError }}</p>

        <div class="mt-5 grid grid-cols-2 gap-2">
          <button @click="showDoc = false" class="rounded-lg bg-white/5 py-2.5 text-xs font-semibold hover:bg-white/10">Bekor qilish</button>
          <button
            @click="submitDoc"
            :disabled="docSaving"
            class="rounded-lg bg-amber-400 py-2.5 text-xs font-bold text-slate-900 hover:bg-amber-300 disabled:opacity-60"
          >
            {{ docSaving ? 'Saqlanmoqda…' : 'Saqlash' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>