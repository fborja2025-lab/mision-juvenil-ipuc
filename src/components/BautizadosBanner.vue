<template>
  <div class="banner">
    <div class="banner-left">
      <div class="banner-icon">
        <Droplets :size="32" color="white" />
      </div>
      <div>
        <p class="banner-label">Bautizados</p>
        <p class="banner-sublabel">Toca para ver →</p>
      </div>
    </div>
    <p class="banner-value">{{ value }}</p>
  </div>
</template>

<script setup>
import { Droplets } from '@lucide/vue'

defineProps({
  value: {
    type: [String, Number],
    default: 0
  }
})
</script>

<style scoped>
.banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: linear-gradient(135deg, #1e3a5f, #2563eb);
  border-radius: 12px;
  padding: 24px;
  color: white;
  width: 100%;
}

.banner-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.banner-icon {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  border: 2px solid rgba(255,255,255,0.3);
  display: flex;
  align-items: center;
  justify-content: center;
}

.banner-label {
  font-size: 1.2rem;
  font-weight: 700;
  margin: 0;
}

.banner-sublabel {
  font-size: 0.75rem;
  color: rgba(255,255,255,0.6);
  margin: 0;
}

.banner-value {
  font-size: 2.5rem;
  font-weight: bold;
  margin: 0;
}
</style>