<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import LoginPage from './components/LoginPage.vue'
import HomePage from './components/HomePage.vue'
import { api, getToken, setToken } from './api.js'

// loading | guest | authed | offline
const state = ref('loading')
const username = ref('')

// Sahifa ochilganda token serverda tekshiriladi.
// Akkaunt rostan bor bo'lsagina bosh sahifa ko'rsatiladi.
const check = async () => {
  if (!getToken()) {
    state.value = 'guest'
    return
  }
  state.value = 'loading'
  try {
    const { data } = await api.get('/auth/me/')
    username.value = data.username
    state.value = 'authed'
  } catch (e) {
    if (e.response?.status === 401 || e.response?.status === 403) {
      setToken(null)
      state.value = 'guest'
    } else {
      state.value = 'offline'
    }
  }
}

const onLogin = (name) => {
  username.value = name
  state.value = 'authed'
}

const onLogout = async () => {
  try {
    await api.post('/auth/logout/')
  } catch {
    /* baribir chiqib ketamiz */
  }
  setToken(null)
  state.value = 'guest'
}

const onUnauthorized = () => (state.value = 'guest')

onMounted(() => {
  window.addEventListener('hh:unauthorized', onUnauthorized)
  check()
})
onUnmounted(() => window.removeEventListener('hh:unauthorized', onUnauthorized))
</script>

<template>
  <div v-if="state === 'loading'" class="flex min-h-screen items-center justify-center bg-[#0b1220]">
    <div class="h-8 w-8 animate-spin rounded-full border-2 border-amber-400 border-t-transparent"></div>
  </div>

  <div
    v-else-if="state === 'offline'"
    class="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0b1220] px-6 text-center text-white"
  >
    <p class="text-sm text-slate-300">Server bilan aloqa yo'q. Backend ishlayotganini tekshiring.</p>
    <button @click="check" class="rounded-lg bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-900">
      Qayta urinish
    </button>
  </div>

  <HomePage v-else-if="state === 'authed'" :username="username" @logout="onLogout" />
  <LoginPage v-else @login="onLogin" />
</template>
