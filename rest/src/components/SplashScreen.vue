<script setup>
import { ref, onMounted } from 'vue'

const props = defineProps({
  duration: { type: Number, default: 2200 },
})
const emit = defineEmits(['done'])

const leaving = ref(false)

onMounted(() => {
  setTimeout(() => {
    leaving.value = true
    setTimeout(() => emit('done'), 600)
  }, props.duration)
})
</script>

<template>
  <div class="splash" :class="{ leaving }">
    <div class="glow"></div>

    <div class="center">
      <div class="logo-wrap">
        <span class="ring ring1"></span>
        <span class="ring ring2"></span>
        <div class="logo">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#0b1220"
               stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
            <circle cx="7" cy="17" r="2" />
            <path d="M9 17h6" />
            <circle cx="17" cy="17" r="2" />
          </svg>
        </div>
      </div>

      <h1 class="title">HaydovchiHisob</h1>
      <p class="tagline">Daromad. Xarajat. Sof foyda.</p>

      <div class="bar"><span class="fill" :style="{ animationDuration: duration + 'ms' }"></span></div>
    </div>

    <div class="road"><span class="dashes"></span></div>
  </div>
</template>

<style scoped>
.splash {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0b1220;
  overflow: hidden;
  transition: opacity 0.6s ease, transform 0.6s ease;
}
.splash.leaving {
  opacity: 0;
  transform: scale(1.04);
  pointer-events: none;
}

.glow {
  position: absolute;
  width: 520px;
  height: 520px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(251, 191, 36, 0.28), transparent 65%);
  animation: breathe 3s ease-in-out infinite;
}

.center {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 0 24px;
}

.logo-wrap {
  position: relative;
  width: 96px;
  height: 96px;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: pop 0.7s cubic-bezier(0.2, 0.9, 0.3, 1.3) both;
}
.logo {
  width: 96px;
  height: 96px;
  border-radius: 28px;
  background: linear-gradient(135deg, #fde047, #f59e0b);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 12px 40px rgba(245, 158, 11, 0.45);
  position: relative;
  z-index: 1;
}
.ring {
  position: absolute;
  inset: 0;
  border-radius: 28px;
  border: 2px solid rgba(251, 191, 36, 0.6);
  animation: ripple 2.2s ease-out infinite;
}
.ring2 { animation-delay: 1.1s; }

.title {
  margin: 28px 0 8px;
  font-size: 34px;
  font-weight: 800;
  letter-spacing: -0.5px;
  color: #fff;
  animation: rise 0.7s 0.25s ease both;
}
.tagline {
  margin: 0;
  font-size: 15px;
  color: #94a3b8;
  animation: rise 0.7s 0.4s ease both;
}

.bar {
  margin-top: 36px;
  width: 180px;
  height: 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
  animation: rise 0.7s 0.55s ease both;
}
.fill {
  display: block;
  height: 100%;
  width: 0;
  border-radius: 999px;
  background: linear-gradient(90deg, #fde047, #f59e0b);
  animation: load linear forwards;
}

.road {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 60px;
  height: 4px;
  overflow: hidden;
  opacity: 0.5;
}
.dashes {
  position: absolute;
  top: 0;
  left: 0;
  width: 200%;
  height: 4px;
  background: repeating-linear-gradient(90deg, #fbbf24 0 36px, transparent 36px 72px);
  animation: drive 1s linear infinite;
}

@keyframes pop {
  from { opacity: 0; transform: scale(0.5); }
  to   { opacity: 1; transform: scale(1); }
}
@keyframes rise {
  from { opacity: 0; transform: translateY(14px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes ripple {
  from { opacity: 0.7; transform: scale(1); }
  to   { opacity: 0; transform: scale(1.7); }
}
@keyframes breathe {
  0%, 100% { transform: scale(1); opacity: 0.8; }
  50%      { transform: scale(1.15); opacity: 1; }
}
@keyframes load {
  from { width: 0; }
  to   { width: 100%; }
}
@keyframes drive {
  from { transform: translateX(0); }
  to   { transform: translateX(-72px); }
}

@media (max-width: 480px) {
  .title { font-size: 28px; }
  .glow { width: 360px; height: 360px; }
}
</style>