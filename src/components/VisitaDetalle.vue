<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { Pencil, Trash2, X, Home, MapPin, UserCheck, BookOpen } from '@lucide/vue'
import { useHojaDeslizable } from '../composables/useHojaDeslizable'

// visita: { id, personaNombre, lugar, hechaPorNombre, temaTitulo, fecha }
// Hoja que sube desde abajo con el detalle de una visita (solo se abre en el celular).
const props = defineProps({
  abierto: Boolean,
  visita: { type: Object, default: null },
  puedeEliminar: { type: Boolean, default: false },
})
const emit = defineEmits(['cerrar', 'editar', 'eliminar'])

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]

const botonCerrar = ref(null)

// Arrastrar la barrita hacia abajo cierra la hoja
const { estilo, iniciar, mover, terminar, reiniciar } = useHojaDeslizable(() => emit('cerrar'))

watch(
  () => props.abierto,
  async (abierto) => {
    if (!abierto) return
    reiniciar()
    await nextTick()
    botonCerrar.value?.focus()
  },
)

function aFecha(texto) {
  const [anio, mes, dia] = texto.split('-').map(Number)
  return new Date(anio, mes - 1, dia)
}

const iniciales = computed(() => {
  const partes = (props.visita?.personaNombre ?? '').trim().split(/\s+/)
  const dos = (partes[0]?.[0] ?? '?') + (partes[1]?.[0] ?? '')
  return dos.toUpperCase()
})

const fechaLarga = computed(() => {
  if (!props.visita?.fecha) return ''
  const fecha = aFecha(props.visita.fecha)
  const base = `${fecha.getDate()} de ${MESES[fecha.getMonth()]}`
  return fecha.getFullYear() === new Date().getFullYear() ? base : `${base} de ${fecha.getFullYear()}`
})

const haceTexto = computed(() => {
  if (!props.visita?.fecha) return ''
  const hoy = new Date()
  const inicioHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  const dias = Math.floor((inicioHoy - aFecha(props.visita.fecha)) / 86400000)
  if (dias <= 0) return 'Hoy'
  if (dias === 1) return 'Ayer'
  return `Hace ${dias} días`
})

const iconoLugar = computed(() => (/casa/i.test(props.visita?.lugar ?? '') ? Home : MapPin))
</script>

<template>
  <Teleport to="body">
    <Transition name="velo">
      <div v-if="abierto" class="velo" @click="emit('cerrar')"></div>
    </Transition>

    <Transition name="hoja">
      <div
        v-if="abierto && visita"
        class="hoja"
        :style="estilo"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detalle-titulo"
        @keydown.esc="emit('cerrar')"
      >
        <span
          class="barrita"
          aria-hidden="true"
          @pointerdown="iniciar"
          @pointermove="mover"
          @pointerup="terminar"
          @pointercancel="terminar"
        ></span>

        <header class="cabecera">
          <span class="avatar" aria-hidden="true">{{ iniciales }}</span>
          <div class="titulos">
            <h2 id="detalle-titulo">{{ visita.personaNombre }}</h2>
            <p>Visita del {{ fechaLarga }} · {{ haceTexto }}</p>
          </div>
          <button ref="botonCerrar" type="button" class="cerrar" aria-label="Cerrar" @click="emit('cerrar')">
            <X :size="22" aria-hidden="true" />
          </button>
        </header>

        <div class="datos">
          <div class="dato">
            <span class="etiqueta"><component :is="iconoLugar" :size="14" aria-hidden="true" /> Lugar</span>
            <span class="valor">{{ visita.lugar || '—' }}</span>
          </div>
          <div class="dato">
            <span class="etiqueta"><UserCheck :size="14" aria-hidden="true" /> Hecha por</span>
            <span class="valor">{{ visita.hechaPorNombre || 'Sin asignar' }}</span>
          </div>
          <div class="dato ancho">
            <span class="etiqueta"><BookOpen :size="14" aria-hidden="true" /> Tema</span>
            <span v-if="visita.temaTitulo" class="pastilla">{{ visita.temaTitulo }}</span>
            <span v-else class="valor">Sin tema</span>
          </div>
        </div>

        <div class="acciones" :class="{ solo: !puedeEliminar }">
          <button type="button" class="editar" @click="emit('editar', visita)">
            <Pencil :size="18" aria-hidden="true" /> Editar
          </button>
          <button v-if="puedeEliminar" type="button" class="eliminar" @click="emit('eliminar', visita)">
            <Trash2 :size="18" aria-hidden="true" /> Eliminar
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.velo {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(11, 47, 107, 0.45);
}
.hoja {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 1001;
  box-sizing: border-box;
  max-width: 560px;
  max-height: 88vh;
  margin: 0 auto;
  padding: 10px 20px calc(24px + env(safe-area-inset-bottom));
  overflow-y: auto;
  border-radius: 28px 28px 0 0;
  background: linear-gradient(170deg, #1d4e9d, #123f88);
  color: #fff;
  transition: transform 0.2s ease;
}
/* Zona táctil amplia para arrastrar; la barrita es el ::after */
.barrita {
  display: block;
  position: relative;
  height: 33px;
  margin: -10px -20px 0;
  cursor: grab;
  touch-action: none;
}
.barrita:active {
  cursor: grabbing;
}
.barrita::after {
  content: '';
  position: absolute;
  top: 10px;
  left: 50%;
  width: 44px;
  height: 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.4);
  transform: translateX(-50%);
}

.cabecera {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 20px;
}
.avatar {
  width: 56px;
  height: 56px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #f9730c;
  color: #fff;
  font-size: 1.15rem;
  font-weight: 700;
}
.titulos {
  flex: 1;
  min-width: 0;
}
.titulos h2 {
  margin: 0;
  font-size: 1.4rem;
  line-height: 1.15;
  overflow-wrap: anywhere;
}
.titulos p {
  margin: 4px 0 0;
  font-size: 0.92rem;
  opacity: 0.92;
}
.cerrar {
  width: 40px;
  height: 40px;
  flex: none;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: #fff;
  cursor: pointer;
}
.cerrar:hover {
  background: rgba(255, 255, 255, 0.16);
}

.datos {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 22px;
}
.dato {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: 12px 14px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.14);
}
.dato.ancho {
  grid-column: 1 / -1;
}
.etiqueta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.82rem;
  opacity: 0.9;
}
.valor {
  font-size: 1.05rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}
.pastilla {
  align-self: flex-start;
  padding: 5px 14px;
  border-radius: 999px;
  background: #fde8cf;
  color: #7a3a07;
  font-size: 0.95rem;
  font-weight: 700;
}

.acciones {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.acciones.solo {
  grid-template-columns: 1fr;
}
.acciones button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 52px;
  border-radius: 999px;
  font-size: 1.05rem;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s, transform 0.15s;
}
.acciones button:active {
  transform: scale(0.97);
}
.editar {
  border: 0;
  background: #fff;
  color: #0b2f6b;
}
.editar:hover {
  background: #eef3fb;
}
.eliminar {
  border: 1px solid rgba(255, 255, 255, 0.7);
  background: transparent;
  color: #fff;
}
.eliminar:hover {
  background: rgba(255, 255, 255, 0.14);
}

button:focus-visible {
  outline: 3px solid #f9730c;
  outline-offset: 2px;
}

.velo-enter-active,
.velo-leave-active {
  transition: opacity 0.25s ease;
}
.velo-enter-from,
.velo-leave-to {
  opacity: 0;
}
.hoja-enter-active,
.hoja-leave-active {
  transition: transform 0.28s ease;
}
.hoja-enter-from,
.hoja-leave-to {
  transform: translateY(100%);
}
</style>