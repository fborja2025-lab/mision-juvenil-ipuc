<script setup>
import StatCard from './components/StatCard.vue'
import BautizadosBanner from './components/BautizadosBanner.vue'
import { Users, BookUser, RefreshCw, Heart } from '@lucide/vue'
</script>

<template>
  <div style="padding: 24px; background: #f1f5f9; min-height: 100vh; display: flex; flex-direction: column; gap: 16px;">
    <div style="display: flex; flex-wrap: wrap; gap: 16px;">
      <StatCard :icon="Users" label="Simpatizantes" value="0" color="blue" />
      <StatCard :icon="BookUser" label="Total registrados" value="0" color="orange" />
      <StatCard :icon="RefreshCw" label="Convertidos" value="0" color="orange" />
      <StatCard :icon="Heart" label="Reconciliados" value="0" color="blue" />
    </div>
    <BautizadosBanner :value="0" />
  </div>
</template>

<style scoped></style>