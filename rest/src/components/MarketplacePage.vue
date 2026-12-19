<script setup>
import { ref, computed, onMounted } from 'vue'
import Icon from './Icon.vue'
import { api } from '../api.js'

const tab = ref('buy')
const listings = ref([])
const loading = ref(false)
const saving = ref(false)
const search = ref('')
const sort = ref('newest')
const form = ref({ name: '', plate: '', km: '', price: '', telegram: '', phone: '', description: '' })
const error = ref('')

const fmt = (n) => String(Math.abs(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
const digits = (value) => Number(String(value || '').replace(/\D/g, ''))

const normalizeTelegram = (value) => value.trim().replace(/^https?:\/\/t\.me\//i, '').replace(/^@/, '')
const telegramLink = (username) => {
  const clean = normalizeTelegram(username)
  return clean ? `https://t.me/${encodeURIComponent(clean)}` : 'https://t.me/'
}

const loadListings = async () => {
  loading.value = true
  error.value = ''
  try {
    listings.value = await api.get('/marketplace/')
  } catch (e) {
    error.value = e.message || 'Eʼlonlarni yuklab boʻlmadi'
  } finally {
    loading.value = false
  }
}

onMounted(loadListings)

const filteredListings = computed(() => {
  const query = search.value.trim().toLowerCase()
  const items = query
    ? listings.value.filter((item) => `${item.name} ${item.plate} ${item.phone || ''} ${item.description}`.toLowerCase().includes(query))
    : [...listings.value]

  if (sort.value === 'cheap') return items.sort((a, b) => a.price - b.price)
  if (sort.value === 'km') return items.sort((a, b) => a.km - b.km)
  return items.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
})

const mineListings = computed(() => listings.value.filter((item) => item.is_owner))

const addListing = async () => {
  const km = digits(form.value.km)
  const price = digits(form.value.price)

  if (!form.value.name.trim() || !form.value.plate.trim() || !km || !price) {
    error.value = 'Mashina, probeg va narx maʼlumotlarini to‘ldiring'
    return
  }
  if (!form.value.telegram.trim() && !form.value.phone.trim()) {
    error.value = 'Telegram yoki telefon raqamini kiriting'
    return
  }
  if (price < 1_000_000) {
    error.value = 'Narx kamida 1 million so‘m bo‘lsin'
    return
  }

  saving.value = true
  error.value = ''
  try {
    await api.post('/marketplace/', {
      name: form.value.name,
      plate: form.value.plate,
      km,
      price,
      telegram: normalizeTelegram(form.value.telegram),
      phone: form.value.phone.trim(),
      description: form.value.description,
    })
    form.value = { name: '', plate: '', km: '', price: '', telegram: '', phone: '', description: '' }
    tab.value = 'buy'
    await loadListings()
  } catch (e) {
    error.value = e.data?.detail ? Object.values(e.data.detail).flat().join(' ') : e.message
  } finally {
    saving.value = false
  }
}

const removeListing = async (id) => {
  if (!window.confirm('Bu eʼlonni o‘chirishni xohlaysizmi?')) return
  try {
    await api.del(`/marketplace/${id}/`)
    listings.value = listings.value.filter((item) => item.id !== id)
  } catch (e) {
    error.value = e.message || 'Eʼlonni o‘chirib boʻlmadi'
  }
}
</script>

<template>
  <div class="relative mt-5">
    <div class="flex items-center justify-between gap-3">
      <div>
        <h2 class="text-base font-bold">Mashina bozori</h2>
        <p class="mt-1 text-[11px] text-slate-400">Mashina sotib olish yoki sotish</p>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-2 rounded-xl bg-[#111b2d] p-1">
      <button
        @click="tab = 'buy'"
        :class="['rounded-lg py-2 text-xs font-semibold', tab === 'buy' ? 'bg-amber-400 text-slate-900' : 'text-slate-400']"
      >
        Sotib olish
      </button>
      <button
        @click="tab = 'sell'"
        :class="['rounded-lg py-2 text-xs font-semibold', tab === 'sell' ? 'bg-amber-400 text-slate-900' : 'text-slate-400']"
      >
        Sotish
      </button>
    </div>

    <template v-if="tab === 'buy'">
      <div class="mt-4 grid gap-2 sm:grid-cols-[1fr_180px]">
        <input
          v-model="search"
          class="w-full rounded-xl border border-white/10 bg-[#111b2d] px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400"
          placeholder="Mashina yoki davlat raqamini qidirish"
        />
        <select v-model="sort" class="rounded-xl border border-white/10 bg-[#111b2d] px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400">
          <option value="newest">Avval yangi</option>
          <option value="cheap">Avval arzon</option>
          <option value="km">Avval kam probeg</option>
        </select>
      </div>

      <p v-if="error" class="mt-3 text-[11px] font-medium text-rose-400">{{ error }}</p>
      <div v-if="loading" class="mt-4 rounded-2xl border border-white/5 bg-[#111b2d] p-8 text-center text-xs text-slate-400">Yuklanmoqda…</div>

      <div v-else-if="!filteredListings.length" class="mt-4 rounded-2xl border border-dashed border-white/10 bg-[#111b2d] p-8 text-center">
        <Icon name="car" class="mx-auto h-8 w-8 text-slate-500" />
        <p class="mt-3 text-xs text-slate-400">{{ search ? 'Mos mashina topilmadi.' : 'Hozircha sotuvga qo‘yilgan mashinalar yo‘q.' }}</p>
      </div>

      <div v-else class="mt-4 grid gap-3 md:grid-cols-2">
        <article v-for="item in filteredListings" :key="item.id" class="rounded-2xl border border-white/5 bg-[#111b2d] p-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="text-sm font-bold">{{ item.name }}</h3>
              <p class="mt-1 text-[11px] text-slate-400">{{ item.plate }} · {{ fmt(item.km) }} km</p>
            </div>
            <div class="text-right text-sm font-bold text-amber-400">{{ fmt(item.price) }} so'm</div>
          </div>
          <p v-if="item.description" class="mt-3 text-xs leading-relaxed text-slate-300">{{ item.description }}</p>
          <div class="mt-3 flex items-center justify-between text-[10px] text-slate-500">
            <span>{{ item.owner || 'Haydovchi' }}</span>
            <span v-if="item.is_owner" class="rounded-full bg-amber-400/10 px-2 py-1 text-amber-400">Sizning e'loningiz</span>
          </div>
          <p v-if="item.phone" class="mt-2 text-xs text-slate-300">📞 {{ item.phone }}</p>
          <div class="mt-4 grid gap-2" :class="item.is_owner ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'">
            <a
              v-if="item.telegram"
              :href="telegramLink(item.telegram)"
              target="_blank"
              class="flex items-center justify-center gap-2 rounded-lg bg-sky-400 py-2.5 text-xs font-bold text-slate-900"
            >
              <Icon name="send" class="h-4 w-4" /> Telegram
            </a>
            <a
              v-if="item.phone"
              :href="`tel:${item.phone.replace(/[^+0-9]/g, '')}`"
              class="flex items-center justify-center gap-2 rounded-lg bg-emerald-400 py-2.5 text-xs font-bold text-slate-900"
            >
              Telefon qilish
            </a>
            <button
              v-if="item.is_owner"
              @click="removeListing(item.id)"
              class="rounded-lg bg-rose-400/10 py-2.5 text-xs font-bold text-rose-400"
            >
              O'chirish
            </button>
          </div>
        </article>
      </div>
    </template>

    <template v-else>
      <div class="mt-4 rounded-2xl border border-white/5 bg-[#111b2d] p-4">
        <h3 class="text-sm font-bold">Mashina sotuvga qo‘yish</h3>

        <div class="mt-4 grid gap-3 sm:grid-cols-2">
          <label class="text-[11px] text-slate-300">Mashina nomi / modeli
            <input v-model="form.name" class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400" placeholder="Masalan: Cobalt" />
          </label>
          <label class="text-[11px] text-slate-300">Davlat raqami
            <input v-model="form.plate" class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs uppercase text-white outline-none focus:border-amber-400" placeholder="01 A 123 AA" />
          </label>
          <label class="text-[11px] text-slate-300">Probeg (km)
            <input v-model="form.km" inputmode="numeric" class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400" placeholder="95000" />
          </label>
          <label class="text-[11px] text-slate-300">Narx (so'm)
            <input v-model="form.price" inputmode="numeric" class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400" placeholder="150000000" />
          </label>
          <label class="text-[11px] text-slate-300 sm:col-span-2">Telegram username yoki havola
            <input v-model="form.telegram" class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400" placeholder="@username" />
          </label>
          <label class="text-[11px] text-slate-300 sm:col-span-2">Telefon raqami
            <input v-model="form.phone" type="tel" class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400" placeholder="+998 90 123 45 67" />
          </label>
          <label class="text-[11px] text-slate-300 sm:col-span-2">Qo‘shimcha maʼlumot
            <textarea v-model="form.description" rows="3" class="mt-1.5 w-full resize-none rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400" placeholder="Holati, yili, rang va boshqa maʼlumotlar" />
          </label>
        </div>

        <p v-if="error" class="mt-3 text-[11px] font-medium text-rose-400">{{ error }}</p>
        <button @click="addListing" :disabled="saving" class="mt-4 w-full rounded-lg bg-amber-400 py-2.5 text-xs font-bold text-slate-900 disabled:cursor-not-allowed disabled:opacity-60">{{ saving ? 'Qo‘shilmoqda…' : 'Sotuvga qo‘yish' }}</button>
      </div>

      <div v-if="mineListings.length" class="mt-4">
        <h3 class="mb-2 text-xs font-bold">Mening eʼlonlarim</h3>
        <div class="space-y-2">
          <div v-for="item in mineListings" :key="item.id" class="flex items-center justify-between rounded-xl border border-white/5 bg-[#111b2d] px-3 py-3">
            <div>
              <div class="text-xs font-bold">{{ item.name }}</div>
              <div class="mt-1 text-[10px] text-slate-400">{{ item.plate }} · {{ fmt(item.price) }} so'm</div>
            </div>
            <button @click="removeListing(item.id)" class="rounded-lg bg-rose-400/10 px-3 py-2 text-[10px] font-bold text-rose-400">O'chirish</button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
