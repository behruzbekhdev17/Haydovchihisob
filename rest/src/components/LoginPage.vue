<script setup>
import { ref } from 'vue'
import { api, setToken } from '../api.js'

const emit = defineEmits(['login'])

const username = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)
const botUrl = import.meta.env.VITE_BOT_URL || 'https://t.me/haydovchihisob_bot'

const handleLogin = async () => {
  if (!username.value.trim() || !password.value.trim()) {
    error.value = 'Username va parolni kiriting'
    return
  }
  error.value = ''
  loading.value = true
  try {
    // Haqiqiy kirish: server token beradi, u saqlanadi va refreshdan keyin ham kirgan holda qolasiz
    const data = await api.post(
      '/auth/login/',
      { username: username.value.trim(), password: password.value },
      { auth: false },
    )
    setToken(data.token)
    emit('login', data.username)
  } catch (e) {
    error.value = e.offline ? "Server bilan aloqa yo'q. Backend ishlayotganini tekshiring." : e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div
    class="relative min-h-screen overflow-hidden bg-[#0b1220] font-sans text-white lg:grid lg:grid-cols-[1.15fr_1fr]"
  >
    <div
      class="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.22),transparent_70%)] lg:hidden"
    ></div>
    <div
      class="pointer-events-none absolute left-0 top-0 hidden h-full w-[58%] bg-[radial-gradient(ellipse_at_20%_0%,rgba(251,191,36,0.16),transparent_60%)] lg:block"
    ></div>

    <!-- CHAP TOMON (faqat noutbuk) -->
    <section class="relative z-10 hidden flex-col justify-center px-16 py-12 lg:flex xl:px-24">
      <div class="absolute left-10 top-8 flex items-center gap-3">
        <img src="http://localhost:8000/static/img/haydovchihisob-icon.svg" alt="rasm" class="h-9 w-9 rounded-xl" />
        <span class="text-sm font-bold tracking-tight">HaydovchiHisob</span>
      </div>

      <h1 class="max-w-md text-[42px] font-extrabold leading-[1.1] tracking-tight xl:text-5xl">
        Kunlik foydangizni bir qarashda ko'ring
      </h1>
      <p class="mt-3 text-sm text-slate-400">Daromad, xarajat va mashina taksi — bitta ilovada.</p>

      <div
        class="mt-8 w-full max-w-md rounded-3xl bg-gradient-to-br from-amber-300 to-amber-500 p-5 text-slate-900 shadow-[0_20px_60px_-15px_rgba(251,191,36,0.5)]"
      >
        <div class="flex items-center gap-2 text-xs font-medium text-slate-800/80">
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M8 3v4M16 3v4M3 10h18" />
          </svg>
          Bugungi sof foyda
        </div>
        <div class="mt-2 text-4xl font-extrabold tracking-tight">
          20 000 <span class="text-base font-semibold">so'm</span>
        </div>
        <div class="mt-4 grid grid-cols-2 gap-3">
          <div class="rounded-xl bg-amber-600/25 px-3 py-2">
            <div class="text-[10px] font-medium text-slate-800/70">Daromad</div>
            <div class="text-sm font-bold">50 000</div>
          </div>
          <div class="rounded-xl bg-amber-600/25 px-3 py-2">
            <div class="text-[10px] font-medium text-slate-800/70">Xarajat</div>
            <div class="text-sm font-bold">30 000</div>
          </div>
        </div>
      </div>
    </section>

    <!-- O'NG TOMON / FORMA -->
    <section
      class="relative z-10 flex min-h-screen flex-col items-center justify-start px-4 pb-8 pt-8 md:justify-center md:px-8 lg:min-h-0 lg:bg-[#131c2e] lg:px-12"
    >
      <!-- Telefon -->
      <div class="mb-6 flex w-full max-w-sm flex-col items-center text-center md:hidden">
        <img
          src="http://localhost:8000/static/img/haydovchihisob-icon.svg"
          alt="rasm"
          class="h-16 w-16 rounded-2xl shadow-[0_10px_30px_-5px_rgba(251,191,36,0.5)]"
        />
        <h1 class="mt-4 text-xl font-extrabold tracking-tight">HaydovchiHisob</h1>
        <p class="mt-1 text-xs text-slate-400">Kunlik foyda va mashina xarajati</p>

        <div class="mt-4 flex items-center gap-2">
          <span class="flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold text-emerald-400">
            <svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
            +50 000
          </span>
          <span class="flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-400/10 px-3 py-1 text-[11px] font-semibold text-rose-400">
            <svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 5v14M5 12l7 7 7-7" /></svg>
            −20 000
          </span>
          <span class="flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold text-amber-400">
            <svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" /></svg>
            30 000
          </span>
        </div>
      </div>

      <!-- Planshet -->
      <div class="mb-5 hidden items-center gap-2 md:flex lg:hidden">
        <img src="http://localhost:8000/static/img/haydovchihisob-icon.svg" alt="rasm" class="h-7 w-7 rounded-lg" />
        <span class="text-sm font-bold">HaydovchiHisob</span>
      </div>

      <form
        @submit.prevent="handleLogin"
        class="w-full max-w-sm rounded-2xl border border-white/10 bg-[#131c2e] p-5 shadow-xl md:max-w-md md:p-6 lg:max-w-sm lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none"
      >
        <h2 class="text-base font-bold">Kirish</h2>
        <p class="mt-1 text-[11px] text-slate-400">Telegram botdan olgan username va parolni kiriting.</p>

        <label class="mt-5 block text-[11px] font-semibold text-slate-200">Username</label>
        <input
          v-model="username"
          type="text"
          placeholder="Botdan olgan username"
          class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none transition focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
        />

        <label class="mt-4 block text-[11px] font-semibold text-slate-200">Parol</label>
        <input
          v-model="password"
          type="password"
          placeholder="Botdan olgan parol"
          class="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d1626] px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none transition focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
        />

        <p v-if="error" class="mt-3 text-[11px] font-medium text-rose-400">{{ error }}</p>

        <button
          type="submit"
          :disabled="loading"
          class="mt-5 w-full rounded-lg bg-amber-400 py-2.5 text-xs font-bold text-slate-900 transition hover:bg-amber-300 active:scale-[0.99] disabled:opacity-60"
        >
          {{ loading ? 'Kirilmoqda…' : 'Kirish' }}
        </button>

        <div class="my-3 text-center text-[11px] text-slate-500">yoki</div>

        <a
          :href="botUrl"
          target="_blank"
          class="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-400 py-2.5 text-xs font-bold text-slate-900 transition hover:bg-sky-300"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
          </svg>
          Telegram orqali ro'yxatdan o'tish
        </a>

        <p class="mt-4 text-center text-[10px] leading-relaxed text-slate-400">
          Birinchi marta? Botda Start tugmasini bosing va telefon raqamingizni yuboring.
        </p>
      </form>

      <!-- Planshet: 3 qadam -->
      <div class="mt-5 hidden items-center gap-2 md:flex lg:hidden">
        <span class="flex items-center gap-2 rounded-full border border-white/10 bg-[#131c2e] px-3 py-1.5 text-[11px] font-medium">
          <b class="flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] text-slate-900">1</b>
          Start bosing
        </span>
        <span class="flex items-center gap-2 rounded-full border border-white/10 bg-[#131c2e] px-3 py-1.5 text-[11px] font-medium">
          <b class="flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] text-slate-900">2</b>
          Telefon yuboring
        </span>
        <span class="flex items-center gap-2 rounded-full border border-white/10 bg-[#131c2e] px-3 py-1.5 text-[11px] font-medium">
          <b class="flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] text-slate-900">3</b>
          Parol oling
        </span>
      </div>
    </section>
  </div>
</template>