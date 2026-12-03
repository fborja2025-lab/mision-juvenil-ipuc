<template>
  <div class="stat-card">
    <div class="stat-icon" :class="color">
      <component :is="icon" :size="24" color="white" />
    </div>
    <div class="stat-info">
      <p class="stat-label">{{ label }}</p>
      <p class="stat-sublabel">Toca para ver →</p>
    </div>
    <p class="stat-value">{{ value }}</p>
    <span class="stat-arrow">→</span>
  </div>
</template>

<script setup>
defineProps({
  icon: Object,
  label: String,
  value: [String, Number],
  color: {
    type: String,
    default: 'blue'
  }
})
</script>

<style scoped>
.stat-card {
  display: flex;
  align-items: center;
  gap: 14px;
  background: white;
  border-radius: 12px;
  padding: 16px;
  flex: 1;
  min-width: 260px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
}
.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.blue { background: #1e3a5f; }
.orange { background: #f97316; }
.stat-info { flex: 1; }
.stat-label {
  font-weight: 700;
  font-size: 1rem;
  color: #1e3a5f;
  margin: 0;
}
.stat-sublabel {
  font-size: 0.75rem;
  color: #aaa;
  margin: 0;
}
.stat-value {
  font-size: 1.5rem;
  font-weight: bold;
  color: #1e3a5f;
  margin: 0;
}
.stat-arrow { color: #ccc; font-size: 1.2rem; }
</style>