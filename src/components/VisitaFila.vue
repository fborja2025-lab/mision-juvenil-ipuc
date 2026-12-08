<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import {
  EllipsisVertical,
  Pencil,
  Trash2,
  HeartHandshake,
  BookOpen,
  CircleMinus,
  CircleCheck,
  Star,
  Heart,
} from '@lucide/vue'
import { ESTADOS } from '../utils/estados'
import { formatearFecha } from '../utils/fechas'

// visita: { id, personaNombre, estado, lugar, hechaPorNombre, temaTitulo, fecha, pendiente }
// Una fila "pendiente" es una persona sin visita reciente: su fecha es la última visita (si la hay).
const props = defineProps({
  visita: { type: Object, required: true },
  puedeEliminar: { type: Boolean, default: false },
})
const emit = defineEmits(['editar', 'eliminar', 'registrar'])

const ICONOS = { simpatizante: CircleCheck, convertido: CircleCheck, reconciliado: Heart, bautizado: Star }

const menuAbierto = ref(false)
const raiz = ref(null)

const config = computed(() => ESTADOS[props.visita.estado] ?? ESTADOS.simpatizante)
const iconoEstado = computed(() => ICONOS[props.visita.estado] ?? CircleCheck)
const iniciales = computed(() => {
  const partes = props.visita.personaNombre.trim().split(/\s+/)
  const dos = (partes[0]?.[0] ?? '?') + (partes[1]?.[0] ?? '')
  return dos.toUpperCase()
})

const detalle = computed(() => {
  const v = props.visita
  if (v.pendiente) return v.fecha ? `Última visita: ${formatearFecha(v.fecha)}` : 'Sin visitas'
  const partes = []
  if (v.lugar) partes.push(v.lugar)
  if (v.hechaPorNombre) partes.push(`Hecha por ${v.hechaPorNombre}`)
  return partes.join(' · ') || 'Sin más detalles'
})

function clicFuera(evento) {
  if (raiz.value && !raiz.value.contains(evento.target)) menuAbierto.value = false
}
function tecla(evento) {
  if (evento.key === 'Escape') menuAbierto.value = false
}

function elegir(accion) {
  menuAbierto.value = false
  emit(accion, props.visita)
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
  <div ref="raiz" class="fila">
    <div class="persona">
      <span class="avatar" aria-hidden="true">{{ iniciales }}</span>
      <div class="datos">
        <p class="nombre">{{ visita.personaNombre }}</p>
        <p class="detalle">{{ detalle }}</p>
      </div>
    </div>

    <span class="insignia" :style="{ background: config.fondo, color: config.texto }">
      <component :is="iconoEstado" :size="14" aria-hidden="true" />
      {{ config.etiqueta }}
    </span>

    <span v-if="visita.pendiente" class="tema sin">—</span>
    <span v-else-if="visita.temaTitulo" class="tema">
      <BookOpen :size="14" aria-hidden="true" />
      <span class="tema-texto">{{ visita.temaTitulo }}</span>
    </span>
    <span v-else class="tema sin">
      <CircleMinus :size="14" aria-hidden="true" /> Sin tema
    </span>

    <span class="fecha">{{ visita.fecha ? formatearFecha(visita.fecha) : '—' }}</span>

    <div class="menu-contenedor">
      <button
        type="button"
        class="menu-boton"
        :aria-label="`Opciones de la visita de ${visita.personaNombre}`"
        aria-haspopup="menu"
        :aria-expanded="menuAbierto"
        @click="menuAbierto = !menuAbierto"
      >
        <EllipsisVertical :size="20" aria-hidden="true" />
      </button>

      <div v-if="menuAbierto" class="menu" role="menu">
        <button v-if="visita.pendiente" type="button" role="menuitem" @click="elegir('registrar')">
          <HeartHandshake :size="16" aria-hidden="true" /> Registrar visita
        </button>
        <template v-else>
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
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fila {
  display: grid;
  grid-template-columns: var(--columnas-visitas);
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  border: 1px solid #dbe4f3;
  border-radius: 16px;
  background: #fff;
}
.persona {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.avatar {
  width: 42px;
  height: 42px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #dbe6f9;
  color: #0b2f6b;
  font-size: 0.95rem;
  font-weight: 700;
}
.datos {
  min-width: 0;
}
.nombre {
  margin: 0;
  color: #0b2f6b;
  font-size: 1.05rem;
  font-weight: 700;
}
.detalle {
  margin: 2px 0 0;
  overflow: hidden;
  color: #4a5f86;
  font-size: 0.88rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.insignia {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  justify-self: start;
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 600;
  white-space: nowrap;
}
.tema {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  justify-self: start;
  max-width: 100%;
  box-sizing: border-box;
  padding: 5px 11px;
  border-radius: 999px;
  background: #e6eefb;
  color: #0b2f6b;
  font-size: 0.85rem;
  font-weight: 600;
}
.tema svg {
  flex: none;
}
.tema-texto {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tema.sin {
  background: #eef0f4;
  color: #6b7c99;
  font-weight: 500;
}
.fecha {
  color: #33415f;
  font-size: 0.92rem;
}

.menu-contenedor {
  position: relative;
}
.menu-boton {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 50%;
  background: #e6eefb;
  color: #1d4e9d;
  cursor: pointer;
}
.menu-boton:hover {
  background: #d3e0f6;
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
  min-width: 180px;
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

@media (max-width: 760px) {
  .fila {
    grid-template-columns: minmax(0, 1fr) 36px;
  }
  .insignia,
  .tema,
  .fecha {
    display: none;
  }
}
</style>
