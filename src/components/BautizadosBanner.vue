<script setup>
import { RouterLink } from 'vue-router'
import { Droplets } from '@lucide/vue'

defineProps({
  valor: { type: Number, default: 0 },
  to: { type: String, default: '' },
})
</script>

<template>
  <component :is="to ? RouterLink : 'div'" :to="to || undefined" class="banner">
    <span class="icono">
      <Droplets :size="44" :stroke-width="1.6" aria-hidden="true" />
    </span>

    <span class="texto">
      <span class="titulo">Bautizados</span>
      <span class="sub">Toca para ver →</span>
    </span>

    <span class="numero">{{ valor }}</span>
  </component>
</template>

<style scoped>
.banner {
  display: flex;
  align-items: center;
  gap: 28px;
  min-height: 96px;
  box-sizing: border-box;
  padding: 16px 40px;
  background: #123f88;
  border-radius: 20px;
  color: #fff;
  text-decoration: none;
  transition: background 0.15s;
}
a.banner:hover {
  background: #0f3774;
}

.icono {
  display: flex;
}
.texto {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.titulo {
  font-size: 24px;
  font-weight: 700;
}
.sub {
  font-size: 15px;
}
.numero {
  font-size: 38px;
  font-weight: 700;
}

@media (max-width: 768px) {
  .banner {
    gap: 14px;
    min-height: 84px;
    padding: 14px 18px;
  }
  .icono :deep(svg) {
    width: 36px;
    height: 36px;
  }
  .titulo {
    font-size: 20px;
  }
  .sub {
    font-size: 13px;
  }
  .numero {
    font-size: 32px;
  }
}
</style>
