<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import {
  HeartHandshake,
  Pencil,
  User,
  Calendar,
  MapPin,
  UserCheck,
  BookOpen,
  Tag,
  X,
  Save,
} from '@lucide/vue'
import SelectPersona from './SelectPersona.vue'
import SelectLista from './SelectLista.vue'
import SelectFecha from './SelectFecha.vue'
import { ESTADOS, ORDEN } from '../utils/estados'
import { LIMITES } from '../utils/validaciones'
import { hoyISO } from '../utils/fechas'

const props = defineProps({
  abierto: Boolean,
  visita: { type: Object, default: null },
  personaInicialId: { type: String, default: '' },
  personas: { type: Array, default: () => [] },
  equipo: { type: Array, default: () => [] },
  temas: { type: Array, default: () => [] },
  usuarioId: { type: String, default: '' },
  guardando: Boolean,
  errorServidor: { type: String, default: '' },
})
const emit = defineEmits(['cerrar', 'guardar'])

const personaId = ref('')
const fecha = ref('')
const lugar = ref('')
const hechaPor = ref('')
const temaId = ref('')
const estadoNuevo = ref('')
const error = ref('')

const buscadorPersona = ref(null)
const campoLugar = ref(null)
const hoy = ref(hoyISO())

const opcionesEquipo = computed(() => [
  { valor: '', etiqueta: 'Sin asignar' },
  ...props.equipo.map((m) => ({ valor: m.id, etiqueta: m.nombre })),
])
const opcionesTemas = computed(() => [
  { valor: '', etiqueta: 'Sin tema' },
  ...props.temas.map((t) => ({ valor: t.id, etiqueta: t.titulo })),
])
const opcionesEstado = [
  { valor: '', etiqueta: 'Sin cambios' },
  ...ORDEN.map((clave) => ({
    valor: clave,
    etiqueta: ESTADOS[clave].etiqueta,
    color: ESTADOS[clave].color,
  })),
]

const personaElegida = computed(() => props.personas.find((p) => p.id === personaId.value) ?? null)
const estadoActual = computed(() =>
  personaElegida.value ? ESTADOS[personaElegida.value.estado]?.etiqueta : '',
)

watch(
  () => props.abierto,
  async (abierto) => {
    if (!abierto) return
    const v = props.visita
    hoy.value = hoyISO()
    personaId.value = v ? v.personaId : props.personaInicialId
    fecha.value = v ? v.fecha : hoy.value
    lugar.value = v?.lugar ?? ''
    hechaPor.value = v
      ? (v.hechaPorId ?? '')
      : props.equipo.some((m) => m.id === props.usuarioId)
        ? props.usuarioId
        : ''
    temaId.value = v?.temaId ?? ''
    estadoNuevo.value = ''
    error.value = ''
    await nextTick()
    if (v) campoLugar.value?.focus()
    else buscadorPersona.value?.enfocar()
  },
)

function enviar() {
  error.value = ''
  if (!personaId.value) {
    error.value = 'Elige la persona visitada.'
    buscadorPersona.value?.enfocar()
    return
  }
  if (!fecha.value) {
    error.value = 'Escribe la fecha de la visita.'
    return
  }
  if (fecha.value > hoy.value) {
    error.value = 'La fecha de la visita no puede ser futura.'
    return
  }

  emit('guardar', {
    persona_id: personaId.value,
    fecha: fecha.value,
    lugar: lugar.value.trim(),
    hecha_por: hechaPor.value,
    tema_id: temaId.value,
    estado: estadoNuevo.value,
  })
}
</script>

<template>
  <Teleport to="body">
    <Transition name="velo">
      <div v-if="abierto" class="velo" @click="emit('cerrar')"></div>
    </Transition>

    <Transition name="panel">
      <form
        v-if="abierto"
        class="panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="visita-titulo"
        novalidate
        @submit.prevent="enviar"
        @keydown.esc="emit('cerrar')"
      >
        <header class="encabezado">
          <span class="icono">
            <component :is="visita ? Pencil : HeartHandshake" :size="22" aria-hidden="true" />
          </span>
          <div class="titulos">
            <h2 id="visita-titulo">{{ visita ? 'Editar visita' : 'Registrar visita' }}</h2>
            <p>
              {{
                visita
                  ? 'Actualiza la información de la visita'
                  : 'Completa la información de la visita'
              }}
            </p>
          </div>
          <button type="button" class="cerrar" aria-label="Cerrar" @click="emit('cerrar')">
            <X :size="20" aria-hidden="true" />
          </button>
        </header>

        <label id="v-persona-etiqueta" for="v-persona-campo">
          <User :size="16" aria-hidden="true" /> Persona
        </label>
        <SelectPersona
          ref="buscadorPersona"
          v-model="personaId"
          :personas="personas"
          :deshabilitado="!!visita"
          labelled-by="v-persona-etiqueta"
          id-base="v-persona"
        />

        <label id="v-fecha-etiqueta">
          <Calendar :size="16" aria-hidden="true" /> Fecha de visita
        </label>
        <SelectFecha v-model="fecha" :max="hoy" labelled-by="v-fecha-etiqueta" id-base="v-fecha" />

        <label for="v-lugar"><MapPin :size="16" aria-hidden="true" /> Lugar de visita</label>
        <input
          id="v-lugar"
          ref="campoLugar"
          v-model="lugar"
          type="text"
          :maxlength="LIMITES.lugar"
          placeholder="Casa de la persona"
          autocomplete="off"
        />

        <label id="v-hecha-etiqueta"><UserCheck :size="16" aria-hidden="true" /> Hecha por</label>
        <SelectLista
          v-model="hechaPor"
          :opciones="opcionesEquipo"
          labelled-by="v-hecha-etiqueta"
          id-base="v-hecha"
        />

        <label id="v-tema-etiqueta"><BookOpen :size="16" aria-hidden="true" /> Tema</label>
        <SelectLista
          v-model="temaId"
          :opciones="opcionesTemas"
          labelled-by="v-tema-etiqueta"
          id-base="v-tema"
        />
        <p v-if="!temas.length" class="pista">Aún no hay temas. Se agregan en Enseñar.</p>

        <label id="v-estado-etiqueta">
          <Tag :size="16" aria-hidden="true" /> Cambiar estado (opcional)
        </label>
        <SelectLista
          v-model="estadoNuevo"
          :opciones="opcionesEstado"
          labelled-by="v-estado-etiqueta"
          id-base="v-estado"
        />
        <p v-if="estadoActual" class="pista">Estado actual: {{ estadoActual }}</p>

        <p v-if="error || errorServidor" class="error" role="alert">
          {{ error || errorServidor }}
        </p>

        <div class="acciones">
          <button type="button" class="cancelar" @click="emit('cerrar')">Cancelar</button>
          <button type="submit" class="guardar" :disabled="guardando">
            <Save :size="18" aria-hidden="true" />
            {{ guardando ? 'Guardando…' : 'Guardar' }}
          </button>
        </div>
      </form>
    </Transition>
  </Teleport>
</template>

<style scoped>
.velo {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(11, 47, 107, 0.35);
}
.panel {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 1001;
  display: flex;
  flex-direction: column;
  width: min(380px, 100vw);
  box-sizing: border-box;
  padding: 24px;
  overflow-y: auto;
  border-radius: 24px 0 0 24px;
  background: linear-gradient(170deg, #1d4e9d, #123f88);
  color: #fff;
}

.encabezado {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 22px;
}
.icono {
  width: 52px;
  height: 52px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.16);
}
.titulos {
  flex: 1;
}
.titulos h2 {
  margin: 0;
  font-size: 1.3rem;
  line-height: 1.15;
}
.titulos p {
  margin: 4px 0 0;
  font-size: 0.9rem;
  opacity: 0.9;
}
.cerrar {
  padding: 4px;
  border: 0;
  background: transparent;
  color: #fff;
  cursor: pointer;
}

label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
  font-size: 0.95rem;
  font-weight: 600;
}
input[type='text'] {
  width: 100%;
  box-sizing: border-box;
  margin-bottom: 16px;
  padding: 12px 16px;
  border: 0;
  border-radius: 999px;
  background: #fff;
  color: #0b2f6b;
  font-family: inherit;
  font-size: 1rem;
}
input::placeholder {
  color: #6b7c99;
}

.pista {
  margin: -8px 0 16px 4px;
  font-size: 0.85rem;
  opacity: 0.9;
}
.error {
  margin: 4px 0 0;
  color: #ffd1b0;
  font-weight: 600;
}

.acciones {
  display: flex;
  gap: 12px;
  margin-top: auto;
  padding-top: 20px;
}
.acciones button {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 13px;
  border-radius: 999px;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s, transform 0.15s;
}
.cancelar {
  border: 1px solid rgba(255, 255, 255, 0.7);
  background: transparent;
  color: #fff;
}
.cancelar:hover {
  background: rgba(255, 255, 255, 0.14);
}
.guardar {
  border: 0;
  background: #f9730c;
  color: #fff;
}
.guardar:hover:not(:disabled) {
  background: #d95f00;
}
.guardar:disabled {
  opacity: 0.6;
  cursor: wait;
}
.acciones button:active {
  transform: scale(0.97);
}

input:focus-visible,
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
.panel-enter-active,
.panel-leave-active {
  transition: transform 0.25s ease;
}
.panel-enter-from,
.panel-leave-to {
  transform: translateX(100%);
}
</style>
