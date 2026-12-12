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
  ChevronRight,
  Home,
  MapPin,
} from '@lucide/vue'
import { ESTADOS } from '../utils/estados'
import { formatearFecha } from '../utils/fechas'

// visita: { id, personaNombre, estado, lugar, hechaPorNombre, temaTitulo, fecha, pendiente }
// Una fila "pendiente" es una persona sin visita reciente: su fecha es la última visita (si la hay).
const props = defineProps({
  visita: { type: Object, required: true },
  puedeEliminar: { type: Boolean, default: false },
})
const emit = defineEmits(['editar', 'eliminar', 'registrar', 'ver'])

const ICONOS = { simpatizante: CircleCheck, convertido: CircleCheck, reconciliado: Heart, bautizado: Star }
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const DIAS_RECIENTE = 3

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

const iconoLugar = computed(() => (/casa/i.test(props.visita.lugar ?? '') ? Home : MapPin))

// Convierte '2026-12-09' en una fecha local (sin desfase de zona horaria)
function aFecha(texto) {
  const [anio, mes, dia] = texto.split('-').map(Number)
  return new Date(anio, mes - 1, dia)
}

const diasDesde = computed(() => {
  if (!props.visita.fecha) return null
  const hoy = new Date()
  const inicioHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  return Math.floor((inicioHoy - aFecha(props.visita.fecha)) / 86400000)
})

const fechaCorta = computed(() => {
  if (!props.visita.fecha) return '—'
  const fecha = aFecha(props.visita.fecha)
  const base = `${fecha.getDate()} ${MESES[fecha.getMonth()]}`
  return fecha.getFullYear() === new Date().getFullYear() ? base : `${base} ${fecha.getFullYear()}`
})

const haceTexto = computed(() => {
  const dias = diasDesde.value
  if (dias === null) return 'Sin visitas'
  if (dias <= 0) return 'Hoy'
  if (dias === 1) return 'Ayer'
  return `Hace ${dias} días`
})

const reciente = computed(
  () => !props.visita.pendiente && diasDesde.value !== null && diasDesde.value <= DIAS_RECIENTE,
)

function tocarEnMovil() {
  emit(props.visita.pendiente ? 'registrar' : 'ver', props.visita)
}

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
  <div ref="raiz" class="fila" :class="{ reciente }">
    <div class="persona">
      <span class="avatar" aria-hidden="true">{{ iniciales }}</span>
      <div class="datos">
        <p class="nombre">{{ visita.personaNombre }}</p>
        <p class="detalle">
          <component
            :is="iconoLugar"
            v-if="!visita.pendiente && visita.lugar"
            class="icono-lugar"
            :size="14"
            aria-hidden="true"
          />
          <span>{{ detalle }}</span>
        </p>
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

    <div class="fecha-movil" :class="{ atrasada: visita.pendiente }">
      <span class="dia">{{ fechaCorta }}</span>
      <span class="hace">{{ haceTexto }}</span>
    </div>
    <ChevronRight class="flecha" :size="20" aria-hidden="true" />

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

    <button
      type="button"
      class="tocar-movil"
      :aria-label="
        visita.pendiente
          ? `Registrar visita a ${visita.personaNombre}`
          : `Ver la visita de ${visita.personaNombre}`
      "
      @click="tocarEnMovil"
    ></button>
  </div>
</template>

<style scoped>
.fila {
  position: relative;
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
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  margin: 2px 0 0;
  color: #4a5f86;
  font-size: 0.88rem;
}
.detalle span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.icono-lugar {
  display: none;
  flex: none;
  color: #1d4e9d;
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

/* Solo se ven en el celular */
.fecha-movil,
.flecha,
.tocar-movil {
  display: none;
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
.menu button:focus-visible,
.tocar-movil:focus-visible {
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

@media (max-width: 768px) {
  .fila {
    grid-template-columns: minmax(0, 1fr) auto 20px;
    gap: 10px;
    padding: 12px 12px 12px 14px;
    box-shadow: 0 2px 10px rgba(11, 47, 107, 0.06);
  }
  .insignia,
  .tema,
  .fecha,
  .menu-contenedor {
    display: none;
  }
  .avatar {
    width: 48px;
    height: 48px;
  }
  .fila.reciente .avatar {
    background: #f9730c;
    color: #fff;
  }
  .icono-lugar {
    display: block;
  }

  .fecha-movil {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
    min-width: 78px;
    padding-left: 12px;
    border-left: 1px solid #e3ebf8;
    text-align: right;
  }
  .fecha-movil .dia {
    color: #0b2f6b;
    font-size: 1.05rem;
    font-weight: 700;
  }
  .fecha-movil .hace {
    color: #6b7c99;
    font-size: 0.85rem;
  }
  .fila.reciente .fecha-movil .hace,
  .fecha-movil.atrasada .hace {
    color: #c2570a;
    font-weight: 600;
  }

  .flecha {
    display: block;
    color: #1d4e9d;
  }

  /* Botón invisible que cubre toda la tarjeta */
  .tocar-movil {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    border: 0;
    border-radius: 16px;
    background: transparent;
    cursor: pointer;
  }
}
</style>