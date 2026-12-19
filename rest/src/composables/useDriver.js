// Barcha ma'lumot SERVERDAN olinadi (bot ham, sayt ham bir xil bazaga yozadi).
import { ref, computed } from 'vue'
import { api } from '../api.js'

const cars = ref([])
const summary = ref(null) // { car, income, expense, profit, km, cars_count }
const todayRecords = ref([])
const trips = ref([])
const loaded = ref(false)
const loadError = ref('')

// Eslatmalar: { car, parts: [...], documents: [...], counts: { overdue, soon } }
const reminders = ref(null)
const remindersLoaded = ref(false)

const activeCar = computed(() => cars.value.find((c) => c.is_active) ?? null)
const activeTrip = computed(() => trips.value.find((t) => t.end_km === null) ?? null)
const lastTrip = computed(() => trips.value.find((t) => t.end_km !== null) ?? null)

async function refreshReminders() {
  try {
    reminders.value = await api.get('/reminders/?all=1')
    remindersLoaded.value = true
  } catch {
    /* eslatmalar yuklanmasa ham asosiy sahifa ishlashda davom etadi */
  }
}

async function refresh() {
  try {
    const [s, c, r, t] = await Promise.all([
      api.get('/summary/'),
      api.get('/cars/'),
      api.get('/records/?today=1'),
      api.get('/trips/'),
    ])
    summary.value = s
    cars.value = c
    todayRecords.value = r
    trips.value = t
    loadError.value = ''
    loaded.value = true

    // Faol mashina yoki probeg o'zgargan bo'lsa (masalan, bot orqali), eslatmalarni ham yangilaymiz
    const rc = reminders.value?.car ?? null
    const ac = activeCar.value
    if (remindersLoaded.value && ((rc?.id ?? null) !== (ac?.id ?? null) || (ac && rc && rc.current_km !== ac.current_km))) {
      refreshReminders()
    }
  } catch (e) {
    if (e.status !== 401 && e.status !== 403) loadError.value = e.message
  }
}

async function addRecord(type, amount) {
  await api.post('/records/', { type, amount })
  await refresh()
}

async function removeRecord(id) {
  await api.del(`/records/${id}/`)
  await refresh()
}

async function addCar(formData) {
  const car = await api.post('/cars/', formData)
  await refresh()
  return car
}

async function activateCar(id) {
  await api.post(`/cars/${id}/activate/`)
  await refresh()
}

async function startTrip(formData) {
  await api.post('/trips/', formData)
  await refresh()
}

async function finishTrip(id, formData) {
  await api.post(`/trips/${id}/finish/`, formData)
  await refresh()
}

const carHistory = (id) => api.get(`/cars/${id}/history/`)

// ---- eslatmalar ----
async function markService(carId, body) {
  const res = await api.post(`/cars/${carId}/service/`, body)
  await Promise.all([refresh(), refreshReminders()])
  return res
}

async function removeServiceLog(id) {
  await api.del(`/service/${id}/`)
  await refreshReminders()
}

async function addDocument(body) {
  const doc = await api.post('/documents/', body)
  await refreshReminders()
  return doc
}

async function removeDocument(id) {
  await api.del(`/documents/${id}/`)
  await refreshReminders()
}

export function useDriver() {
  return {
    cars, summary, todayRecords, trips, loaded, loadError,
    activeCar, activeTrip, lastTrip,
    reminders, remindersLoaded,
    refresh, addRecord, removeRecord, addCar, activateCar, startTrip, finishTrip, carHistory,
    refreshReminders, markService, removeServiceLog, addDocument, removeDocument,
  }
}