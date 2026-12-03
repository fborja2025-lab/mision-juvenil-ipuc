<script setup>
import { RouterLink } from 'vue-router'
import { ArrowRight } from '@lucide/vue'

defineProps({
  titulo: { type: String, required: true },
  valor: { type: Number, default: 0 },
  icono: { type: [Object, Function], required: true },
  color: { type: String, default: '#1d4e9d' },
  to: { type: String, default: '' },
})
</script>

<template>
  <component
    :is="to ? RouterLink : 'div'"
    :to="to || undefined"
    class="tarjeta"
    :style="{ '--color': color }"
  >
    <span class="icono">
      <component :is="icono" :size="30" :stroke-width="2" aria-hidden="true" />
    </span>

    <span class="texto">
      <span class="titulo">{{ titulo }}</span>
      <span class="sub">Toca para ver →</span>
    </span>

    <span class="numero">{{ valor }}</span>

    <span class="flecha" aria-hidden="true">
      <ArrowRight :size="20" />
    </span>
  </component>
</template>

<style scoped>
.tarjeta {
  display: flex;
  align-items: center;
  gap: 20px;
  min-width: 0;
  box-sizing: border-box;
  padding: 16px 20px 16px 14px;
  background: #fff;
  border: 1px solid #e3ebf8;
  border-left: 6px solid var(--color);
  border-radius: 20px;
  box-shadow: 0 8px 22px rgba(29, 78, 157, 0.1);
  color: #0b2f6b;
  text-decoration: none;
  transition: transform 0.15s, box-shadow 0.15s;
}
a.tarjeta:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 28px rgba(29, 78, 157, 0.16);
}

.icono {
  width: 64px;
  height: 64px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--color);
  color: #fff;
}

.texto {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.titulo {
  font-size: 20px;
  font-weight: 700;
}
.sub {
  font-size: 14px;
  color: #4f648c;
}

.numero {
  font-size: 34px;
  font-weight: 700;
}

.flecha {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #eaf2ff;
  color: #1d4e9d;
}

@media (max-width: 768px) {
  .tarjeta {
    gap: 12px;
    padding: 12px 12px 12px 8px;
  }
  .icono {
    width: 44px;
    height: 44px;
  }
  .icono :deep(svg) {
    width: 22px;
    height: 22px;
  }
  .titulo {
    font-size: 16px;
  }
  .sub {
    font-size: 13px;
  }
  .numero {
    font-size: 28px;
  }
  .flecha {
    display: none;
  }
}
</style>
