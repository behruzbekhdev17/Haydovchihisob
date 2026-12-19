<script setup>
import { ref, onMounted } from 'vue'
import Icon from './Icon.vue'
import CarAddModal from './CarAddModal.vue'
import { useDriver } from '../composables/useDriver.js'

const emit = defineEmits(['history'])
const { cars, loaded, activateCar } = useDriver()

const showAdd = ref(false)
const busy = ref(0)
const error = ref('')

const fmt = (n) => String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

const choose = async (car) => {
  if (car.is_active || busy.value) return
  busy.value = car.id
  error.value = ''
  try {
    await activateCar(car.id)
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = 0
  }
}

// Mashina yo'q bo'lsa, darrov qo'shishni so'raymiz
onMounted(() => {
  if (loaded.value && !cars.value.length) showAdd.value = true
})
</script>

<template>
  <div class="relative">
    <div class="mt-5 flex items-center justify-between">
      <h2 class="text-base font-bold">Mashinalarim</h2>
      <button
        @click="showAdd = true"
        class="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-900 transition hover:bg-amber-300"
      >
        + Mashina qo'shish
      </button>
    </div>
    <p class="mt-1 text-[11px] text-slate-400">Yozuvlar ✓ belgili (faol) mashinaga ketadi. Har mashinaning tarixi alohida.</p>

    <p v-if="error" class="mt-3 text-[11px] font-medium text-rose-400">{{ error }}</p>

    <div v-if="!cars.length" class="mt-4 rounded-2xl border border-white/5 bg-[#111b2d] p-8 text-center text-xs text-slate-400">
      Hali mashina qo'shilmagan. «Mashina qo'shish» tugmasini bosing.
    </div>

    <div class="mt-4 grid gap-3 md:grid-cols-2">
      <div
        v-for="c in cars"
        :key="c.id"
        :class="[
          'rounded-2xl border p-4 transition',
          c.is_active ? 'border-amber-400/50 bg-amber-400/5' : 'border-white/5 bg-[#111b2d]',
        ]"
      >
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <span class="flex h-9 w-9 items-center justify-center rounded-full bg-amber-400/15 text-amber-400">
              <Icon name="car" class="h-4 w-4" />
            </span>
            <div>
              <div class="text-sm font-bold">{{ c.name }}</div>
              <div class="text-[11px] text-slate-400">{{ c.year ? c.year + ' yil · ' : '' }}{{ fmt(c.current_km) }} km</div>
            </div>
          </div>
          <span
            v-if="c.is_active"
            class="flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-400"
          >
            <Icon name="check" class="h-3 w-3" /> Faol
          </span>
        </div>

        <div class="mt-3 grid grid-cols-3 gap-2 text-center">
          <div class="rounded-lg bg-white/5 py-2">
            <div class="text-[10px] text-slate-400">Daromad</div>
            <div class="text-xs font-bold text-emerald-400">{{ fmt(c.income) }}</div>
          </div>
          <div class="rounded-lg bg-white/5 py-2">
            <div class="text-[10px] text-slate-400">Xarajat</div>
            <div class="text-xs font-bold text-rose-400">{{ fmt(c.expense) }}</div>
          </div>
          <div class="rounded-lg bg-white/5 py-2">
            <div class="text-[10px] text-slate-400">Sof foyda</div>
            <div :class="['text-xs font-bold', c.profit < 0 ? 'text-rose-400' : 'text-white']">
              {{ c.profit < 0 ? '−' : '' }}{{ fmt(c.profit) }}
            </div>
          </div>
        </div>

        <div class="mt-3 grid grid-cols-2 gap-2">
          <button
            @click="choose(c)"
            :disabled="c.is_active || busy === c.id"
            :class="[
              'rounded-lg py-2 text-[11px] font-bold transition',
              c.is_active ? 'bg-white/5 text-slate-500' : 'bg-amber-400 text-slate-900 hover:bg-amber-300',
            ]"
          >
            {{ c.is_active ? 'Tanlangan' : busy === c.id ? '…' : "Shunga o'tish" }}
          </button>
          <button @click="emit('history', c.id)" class="rounded-lg bg-white/5 py-2 text-[11px] font-semibold hover:bg-white/10">
            Tarixi
          </button>
        </div>
      </div>
    </div>

    <CarAddModal
      v-if="showAdd"
      :first="!cars.length"
      @close="showAdd = false"
      @done="showAdd = false"
    />
  </div>
</template>
