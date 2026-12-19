<script setup>
import { ref, computed } from 'vue'
import Icon from './Icon.vue'
import { useDriver } from '../composables/useDriver.js'
import { resizeToBlob } from '../utils/image.js'

// Ma'lumot serverdan keladi; yo'l boshlash/tugatish ham serverga yoziladi va mashina tarixiga tushadi
const { activeCar, activeTrip, lastTrip, summary, startTrip, finishTrip } = useDriver()
const emit = defineEmits(['needCar'])

const todayKm = computed(() => summary.value?.km ?? 0)

const open = ref(false)
const km = ref('')
const blob = ref(null)
const preview = ref('')
const error = ref('')
const saving = ref(false)
const finishing = computed(() => !!activeTrip.value)

const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
const timeOf = (ts) => {
  const d = new Date(ts)
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
}

const openModal = () => {
  if (!activeCar.value && !finishing.value) return emit('needCar')
  km.value = ''
  blob.value = null
  preview.value = ''
  error.value = ''
  open.value = true
}

const onFile = async (e) => {
  const file = e.target.files?.[0]
  if (!file) return
  try {
    blob.value = await resizeToBlob(file)
    preview.value = URL.createObjectURL(blob.value)
    error.value = ''
  } catch (err) {
    error.value = err.message
  }
}

const submit = async () => {
  const value = parseInt(String(km.value).replace(/\D/g, ''), 10)
  if (!blob.value) return (error.value = 'Spidometr rasmini yuklang')
  if (isNaN(value)) return (error.value = "Kilometr ko'rsatkichini kiriting")
  if (finishing.value && value < activeTrip.value.start_km)
    return (error.value = `Yakuniy ko'rsatkich ${fmt(activeTrip.value.start_km)} km dan kam bo'lmasin`)

  const fd = new FormData()
  saving.value = true
  try {
    if (finishing.value) {
      fd.append('end_km', value)
      fd.append('end_photo', blob.value, 'end.jpg')
      await finishTrip(activeTrip.value.id, fd)
    } else {
      fd.append('start_km', value)
      fd.append('start_photo', blob.value, 'start.jpg')
      await startTrip(fd)
    }
    open.value = false
  } catch (e) {
    error.value = e.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="rounded-2xl border border-white/5 bg-[#111b2d] p-4">
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-2 text-sm font-bold">
        <Icon name="gauge" class="h-4 w-4 text-amber-400" />
        Mashina probegi
      </div>
      <span
        v-if="activeTrip"
        class="flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-400"
      >
        <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400"></span>
        Yo'lda
      </span>
      <span v-else class="text-[11px] text-slate-400">Bugun: {{ fmt(todayKm) }} km</span>
    </div>

    <!-- Yo'lda -->
    <div v-if="activeTrip" class="mt-3">
      <div class="flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
        <img :src="activeTrip.start_photo" alt="Oldin" class="h-14 w-14 rounded-lg object-cover" />
        <div class="min-w-0 text-xs">
          <div class="text-slate-400">Yo'lga chiqdi · {{ timeOf(activeTrip.started_at) }}</div>
          <div class="mt-0.5 text-sm font-bold">{{ fmt(activeTrip.start_km) }} km</div>
        </div>
      </div>
      <button
        @click="openModal"
        class="mt-3 w-full rounded-lg bg-rose-400 py-2.5 text-xs font-bold text-slate-900 transition hover:bg-rose-300"
      >
        Yo'lni tugatish
      </button>
    </div>

    <!-- Yo'lda emas -->
    <div v-else class="mt-3">
      <p class="text-[11px] leading-relaxed text-slate-400">
        Yo'lga chiqishdan oldin spidometr rasmini oling, yo'l tugagach yana bir rasm yuklang.
        <span v-if="activeCar"> Probeg <b class="text-slate-200">{{ activeCar.name }}</b> tarixiga yoziladi.</span>
      </p>

      <div v-if="lastTrip" class="mt-3 flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
        <div class="relative">
          <img :src="lastTrip.start_photo" alt="Oldin" class="h-12 w-12 rounded-lg object-cover" />
          <span class="absolute inset-x-0 bottom-0 rounded-b-lg bg-black/60 text-center text-[8px]">Oldin</span>
        </div>
        <div class="relative">
          <img :src="lastTrip.end_photo" alt="Keyin" class="h-12 w-12 rounded-lg object-cover" />
          <span class="absolute inset-x-0 bottom-0 rounded-b-lg bg-black/60 text-center text-[8px]">Keyin</span>
        </div>
        <div class="text-xs">
          <div class="text-slate-400">Oxirgi yo'l</div>
          <div class="text-sm font-bold text-amber-400">{{ fmt(lastTrip.distance) }} km</div>
        </div>
      </div>

      <button
        @click="openModal"
        class="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 py-2.5 text-xs font-bold text-slate-900 transition hover:bg-amber-300"
      >
        <Icon name="camera" class="h-4 w-4" />
        Yo'lni boshlash
      </button>
    </div>

    <!-- Modal -->
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 md:items-center md:p-4"
      @click.self="open = false"
    >
      <div class="w-full max-w-sm rounded-t-3xl border border-white/10 bg-[#131c2e] p-5 md:rounded-3xl">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold">
            {{ finishing ? "Yo'l tugadi — keyingi rasm" : "Yo'lga chiqishdan oldingi rasm" }}
          </h3>
          <button @click="open = false" class="text-slate-400 hover:text-white">
            <Icon name="close" class="h-5 w-5" />
          </button>
        </div>

        <label
          class="mt-4 flex h-40 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-white/20 bg-[#0d1626] text-xs text-slate-400 transition hover:border-amber-400/60"
        >
          <img v-if="preview" :src="preview" alt="Spidometr" class="h-full w-full object-cover" />
          <template v-else>
            <Icon name="camera" class="mb-2 h-7 w-7 text-amber-400" />
            Spidometr rasmini oling
          </template>
          <input type="file" accept="image/*" capture="environment" class="hidden" @change="onFile" />
        </label>

        <label class="mt-4 block text-[11px] font-semibold text-slate-200">Spidometr ko'rsatkichi (km)</label>
        <input
          v-model="km"
          type="text"
          inputmode="numeric"
          placeholder="Masalan: 125400"
          class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
        />

        <p v-if="error" class="mt-3 text-[11px] font-medium text-rose-400">{{ error }}</p>

        <div class="mt-5 grid grid-cols-2 gap-2">
          <button @click="open = false" class="rounded-lg bg-white/5 py-2.5 text-xs font-semibold hover:bg-white/10">
            Bekor qilish
          </button>
          <button
            @click="submit"
            :disabled="saving"
            class="rounded-lg bg-amber-400 py-2.5 text-xs font-bold text-slate-900 hover:bg-amber-300 disabled:opacity-60"
          >
            {{ saving ? 'Saqlanmoqda…' : 'Saqlash' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>