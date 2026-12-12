<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { EllipsisVertical, Pencil, Trash2, Phone, MapPin, CalendarDays, Clock } from '@lucide/vue'
import { ESTADOS } from '../utils/estados'

const props = defineProps({
  persona: { type: Object, required: true },
  puedeEliminar: { type: Boolean, default: false },
})
const emit = defineEmits(['editar', 'eliminar'])

const DIAS_SIN_VISITA = 30
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

const menuAbierto = ref(false)
const raiz = ref(null)

const config = computed(() => ESTADOS[props.persona.estado])
const inicial = computed(() => props.persona.nombre.trim()[0]?.toUpperCase() ?? '?')

// Convierte '2026-12-07' en una fecha local (sin desfase de zona horaria)
function aFecha(texto) {
  const [anio, mes, dia] = texto.split('-').map(Number)
  return new Date(anio, mes - 1, dia)
}

function formatearCorta(texto) {
  const fecha = aFecha(texto)
  const base = `${fecha.getDate()} ${MESES[fecha.getMonth()]}`
  return fecha.getFullYear() === new Date().getFullYear() ? base : `${base} ${fecha.getFullYear()}`
}

const diasSinVisita = computed(() => {
  if (!props.persona.ultimaVisita) return null
  const hoy = new Date()
  const inicioHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  return Math.floor((inicioHoy - aFecha(props.persona.ultimaVisita)) / 86400000)
})

const atrasada = computed(
  () => !props.persona.ultimaVisita || diasSinVisita.value > DIAS_SIN_VISITA,
)

const textoVisita = computed(() => {
  if (!props.persona.ultimaVisita) return 'Sin visitas'
  if (atrasada.value) return `Sin visita hace ${diasSinVisita.value} días`
  return `Última visita: ${formatearCorta(props.persona.ultimaVisita)}`
})

function clicFuera(evento) {
  if (raiz.value && !raiz.value.contains(evento.target)) menuAbierto.value = false
}
function tecla(evento) {
  if (evento.key === 'Escape') menuAbierto.value = false
}

function elegir(accion) {
  menuAbierto.value = false
  emit(accion, props.persona)
}

onMounted(() => {
  document.addEventListener('click', clicFuera)
  document.addEventListener('keydown', tecla)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', clicFuera)
  document.removeEventListener('keydown', tecla)
})
</script>

<template>
  <div ref="raiz" class="fila" :style="{ borderLeftColor: config.color }">
    <span class="avatar" :style="{ background: config.color }" aria-hidden="true">{{ inicial }}</span>

    <div class="datos">
      <div class="encabezado">
        <p class="nombre">{{ persona.nombre }}</p>
        <span class="insignia" :style="{ background: config.fondo, color: config.texto }">
          <span class="punto" :style="{ background: config.punto }"></span>
          {{ config.etiqueta }}
        </span>
      </div>

      <p v-if="persona.telefono" class="linea">
        <Phone :size="16" aria-hidden="true" />
        <span>{{ persona.telefono }}</span>
      </p>
      <p v-if="persona.direccion" class="linea">
        <MapPin :size="16" aria-hidden="true" />
        <span>{{ persona.direccion }}</span>
      </p>

      <p class="visita" :class="{ atrasada }">
        <Clock v-if="atrasada" :size="14" aria-hidden="true" />
        <CalendarDays v-else :size="14" aria-hidden="true" />
        {{ textoVisita }}
      </p>
    </div>

    <div class="menu-contenedor">
      <button
        type="button"
        class="menu-boton"
        :aria-label="`Opciones de ${persona.nombre}`"
        aria-haspopup="menu"
        :aria-expanded="menuAbierto"
        @click="menuAbierto = !menuAbierto"
      >
        <EllipsisVertical :size="20" aria-hidden="true" />
      </button>

      <div v-if="menuAbierto" class="menu" role="menu">
        <button type="button" role="menuitem" @click="elegir('editar')">
          <Pencil :size="16" aria-hidden="true" /> Editar
        </button>
        <button
          v-if="puedeEliminar"
          type="button"
          role="menuitem"
          class="peligro"
          @click="elegir('eliminar')"
        >
          <Trash2 :size="16" aria-hidden="true" /> Eliminar
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fila {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 16px;
  border: 1px solid #dbe4f3;
  border-left: 4px solid #1d4e9d;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(11, 47, 107, 0.06);
}
.avatar {
  width: 52px;
  height: 52px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  font-size: 1.25rem;
  font-weight: 700;
}
.datos {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.encabezado {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
}
.nombre {
  margin: 0;
  color: #0b2f6b;
  font-size: 1.1rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}
.insignia {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 11px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 600;
  white-space: nowrap;
}
.punto {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.linea {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 0;
  color: #4a5f86;
  font-size: 0.95rem;
}
.linea svg {
  flex: none;
  margin-top: 2px;
  color: #1d4e9d;
}
.linea span {
  min-width: 0;
  overflow-wrap: anywhere;
}
.visita {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  align-self: flex-start;
  margin: 2px 0 0;
  padding: 5px 12px;
  border-radius: 999px;
  background: #e6eefb;
  color: #1d4e9d;
  font-size: 0.85rem;
  font-weight: 600;
}
.visita.atrasada {
  border: 1px solid #f6d9b3;
  background: #fdf0e1;
  color: #9a4a00;
}
.menu-contenedor {
  position: relative;
  flex: none;
}
.menu-boton {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: #1d4e9d;
  cursor: pointer;
}
.menu-boton:hover {
  background: #eef3fb;
}
.menu-boton:focus-visible,
.menu button:focus-visible {
  outline: 3px solid #f9730c;
  outline-offset: 2px;
}
.menu {
  position: absolute;
  top: 100%;
  right: 0;
  z-index: 20;
  min-width: 160px;
  padding: 6px;
  border: 1px solid #dbe4f3;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 10px 28px rgba(11, 47, 107, 0.18);
}
.menu button {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #0b2f6b;
  font-size: 0.95rem;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}
.menu button:hover {
  background: #eef3fb;
}
.menu .peligro {
  color: #b42318;
}
.menu .peligro:hover {
  background: #fdecea;
}

@media (max-width: 600px) {
  .fila {
    gap: 12px;
    padding: 14px;
  }
  .avatar {
    width: 48px;
    height: 48px;
    font-size: 1.15rem;
  }
}
</style>