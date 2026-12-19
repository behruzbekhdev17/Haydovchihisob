<script setup>
import { ref } from 'vue'
import Icon from './Icon.vue'
import { useDriver } from '../composables/useDriver.js'
import { resizeToBlob } from '../utils/image.js'

const props = defineProps({ first: Boolean }) // birinchi mashina bo'lsa yopib bo'lmaydi
const emit = defineEmits(['close', 'done'])

const { addCar } = useDriver()

const quick = ['Cobalt', 'Malibu', 'Nexia', 'Spark']
const name = ref('')
const km = ref('')
const year = ref('')
const blob = ref(null)
const preview = ref('')
const activate = ref(true)
const error = ref('')
const saving = ref(false)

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
  const carYear = parseInt(String(year.value).replace(/\D/g, ''), 10)
  if (!name.value.trim()) return (error.value = 'Mashina nomini yozing')
  if (!blob.value) return (error.value = 'Spidometr rasmini yuklang')
  if (isNaN(value)) return (error.value = "Probegni (km) kiriting")
  if (!carYear || carYear < 1900 || carYear > new Date().getFullYear() + 1)
    return (error.value = 'Mashina yilini to\'g\'ri kiriting')

  const fd = new FormData()
  fd.append('name', name.value.trim())
  fd.append('km', value)
  fd.append('year', carYear)
  fd.append('photo', blob.value, 'odometer.jpg')
  fd.append('activate', activate.value ? 'true' : 'false')

  saving.value = true
  try {
    const car = await addCar(fd)
    emit('done', car)
  } catch (e) {
    error.value = e.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center md:p-4"
    @click.self="!props.first && emit('close')"
  >
    <div class="max-h-[92vh] w-full max-w-sm overflow-y-auto rounded-t-3xl border border-white/10 bg-[#131c2e] p-5 md:rounded-3xl">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-bold">{{ first ? "Birinchi mashinangizni qo'shing" : "Mashina qo'shish" }}</h3>
        <button v-if="!first" @click="emit('close')" class="text-slate-400 hover:text-white">
          <Icon name="close" class="h-5 w-5" />
        </button>
      </div>
      <p class="mt-1 text-[11px] leading-relaxed text-slate-400">
        Spidometr rasmini oling va ko'rsatkichni yozing. Bu probeg mashina tarixiga yoziladi.
      </p>

      <label class="mt-4 block text-[11px] font-semibold text-slate-200">Mashina</label>
      <div class="mt-1.5 flex flex-wrap gap-2">
        <button
          v-for="q in quick"
          :key="q"
          type="button"
          @click="name = q"
          :class="[
            'rounded-lg px-3 py-1.5 text-[11px] font-semibold transition',
            name === q ? 'bg-amber-400 text-slate-900' : 'bg-white/5 text-slate-300 hover:bg-white/10',
          ]"
        >
          {{ q }}
        </button>
      </div>
      <input
        v-model="name"
        type="text"
        maxlength="40"
        placeholder="Yoki o'zingiz yozing (masalan: Gentra)"
        class="mt-2 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
      />

      <label
        class="mt-4 flex h-36 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-white/20 bg-[#0d1626] text-xs text-slate-400 transition hover:border-amber-400/60"
      >
        <img v-if="preview" :src="preview" alt="Spidometr" class="h-full w-full object-cover" />
        <template v-else>
          <Icon name="camera" class="mb-2 h-7 w-7 text-amber-400" />
          Probeg (spidometr) rasmini oling
        </template>
        <input type="file" accept="image/*" capture="environment" class="hidden" @change="onFile" />
      </label>

      <label class="mt-4 block text-[11px] font-semibold text-slate-200">Probeg (km)</label>
      <input
        v-model="km"
        type="text"
        inputmode="numeric"
        placeholder="Masalan: 125400"
        @keyup.enter="submit"
        class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
      />

      <label class="mt-4 block text-[11px] font-semibold text-slate-200">Mashina yili</label>
      <input
        v-model="year"
        type="text"
        inputmode="numeric"
        maxlength="4"
        placeholder="Masalan: 2020"
        @keyup.enter="submit"
        class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
      />

      <label v-if="!first" class="mt-4 flex items-center gap-2 text-[11px] text-slate-300">
        <input v-model="activate" type="checkbox" class="h-4 w-4 accent-amber-400" />
        Shu mashinaga o'tish (yozuvlar shunga ketadi)
      </label>

      <p v-if="error" class="mt-3 text-[11px] font-medium text-rose-400">{{ error }}</p>

      <button
        @click="submit"
        :disabled="saving"
        class="mt-5 w-full rounded-lg bg-amber-400 py-2.5 text-xs font-bold text-slate-900 hover:bg-amber-300 disabled:opacity-60"
      >
        {{ saving ? 'Saqlanmoqda…' : 'Saqlash' }}
      </button>
    </div>
  </div>
</template>
