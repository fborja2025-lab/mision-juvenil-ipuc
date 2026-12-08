<script setup>
import { ref, watch, nextTick } from 'vue'
import { UserPlus, Pencil, User, Phone, MapPin, Tag, ShieldCheck, X, Save } from '@lucide/vue'
import SelectEstado from './SelectEstado.vue'
import {
  LIMITES,
  limpiarTelefonoEscrito,
  normalizarTelefono,
  normalizarTexto,
  telefonoValido,
} from '../utils/validaciones'

const props = defineProps({
  abierto: Boolean,
  persona: { type: Object, default: null },
  existentes: { type: Array, default: () => [] },
  guardando: Boolean,
  errorServidor: { type: String, default: '' },
})
const emit = defineEmits(['cerrar', 'guardar'])

const nombre = ref('')
const telefono = ref('')
const direccion = ref('')
const estado = ref('simpatizante')
const autoriza = ref(false)
const error = ref('')
const advertencia = ref('')
const duplicadoAvisado = ref('')
const campoNombre = ref(null)
const campoTelefono = ref(null)

watch(
  () => props.abierto,
  async (abierto) => {
    if (!abierto) return
    const p = props.persona
    nombre.value = p?.nombre ?? ''
    telefono.value = p?.telefono ?? ''
    direccion.value = p?.direccion ?? ''
    estado.value = p?.estado ?? 'simpatizante'
    autoriza.value = !!p
    error.value = ''
    advertencia.value = ''
    duplicadoAvisado.value = ''
    await nextTick()
    campoNombre.value?.focus()
  },
)

watch(telefono, (valor) => {
  const limpio = limpiarTelefonoEscrito(valor)
  if (limpio !== valor) telefono.value = limpio
})

watch([nombre, telefono], () => {
  advertencia.value = ''
})

function buscarDuplicado(tel, nom) {
  const nombreNormal = normalizarTexto(nom)
  for (const otra of props.existentes) {
    if (props.persona && otra.id === props.persona.id) continue
    if (normalizarTelefono(otra.telefono) === tel) return { otra, motivo: 'teléfono' }
    if (normalizarTexto(otra.nombre) === nombreNormal) return { otra, motivo: 'nombre' }
  }
  return null
}

function enviar() {
  error.value = ''
  const nom = nombre.value.trim()
  const tel = normalizarTelefono(telefono.value)

  if (!nom) {
    error.value = 'Escribe el nombre de la persona.'
    campoNombre.value?.focus()
    return
  }
  if (!telefonoValido(tel)) {
    error.value = 'El teléfono es obligatorio: solo números y +, de 7 a 15 dígitos.'
    campoTelefono.value?.focus()
    return
  }
  if (!autoriza.value) {
    error.value = 'Falta la autorización de datos para guardar.'
    return
  }

  const duplicado = buscarDuplicado(tel, nom)
  const clave = `${tel}|${normalizarTexto(nom)}`
  if (duplicado && duplicadoAvisado.value !== clave) {
    advertencia.value = `Ya existe ${duplicado.otra.nombre} con ese ${duplicado.motivo}. Si es otra persona, pulsa Guardar de nuevo.`
    duplicadoAvisado.value = clave
    return
  }

  emit('guardar', {
    nombre: nom,
    telefono: tel,
    direccion: direccion.value.trim(),
    estado: estado.value,
    autoriza_datos: true,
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
        aria-labelledby="panel-titulo"
        novalidate
        @submit.prevent="enviar"
        @keydown.esc="emit('cerrar')"
      >
        <header class="encabezado">
          <span class="icono">
            <component :is="persona ? Pencil : UserPlus" :size="22" aria-hidden="true" />
          </span>
          <div class="titulos">
            <h2 id="panel-titulo">{{ persona ? 'Editar persona' : 'Registrar persona' }}</h2>
            <p>
              {{
                persona
                  ? 'Actualiza la información de la persona'
                  : 'Completa la información del simpatizante'
              }}
            </p>
          </div>
          <button type="button" class="cerrar" aria-label="Cerrar" @click="emit('cerrar')">
            <X :size="20" aria-hidden="true" />
          </button>
        </header>

        <label for="p-nombre"><User :size="16" aria-hidden="true" /> Nombre</label>
        <input
          id="p-nombre"
          ref="campoNombre"
          v-model="nombre"
          type="text"
          :maxlength="LIMITES.nombre"
          placeholder="Nombre y apellido"
          autocomplete="off"
        />

        <label for="p-telefono"><Phone :size="16" aria-hidden="true" /> Teléfono</label>
        <input
          id="p-telefono"
          ref="campoTelefono"
          v-model="telefono"
          type="tel"
          inputmode="tel"
          maxlength="20"
          placeholder="300 000 0000"
          autocomplete="off"
        />

        <label for="p-direccion"><MapPin :size="16" aria-hidden="true" /> Dirección</label>
        <input
          id="p-direccion"
          v-model="direccion"
          type="text"
          :maxlength="LIMITES.direccion"
          placeholder="Dirección donde vive"
          autocomplete="off"
        />

        <label id="p-estado-etiqueta"><Tag :size="16" aria-hidden="true" /> Estado</label>
        <SelectEstado v-model="estado" labelled-by="p-estado-etiqueta" id-base="p-estado" />

        <label class="autorizacion">
          <ShieldCheck :size="26" aria-hidden="true" />
          <span>La persona autoriza el tratamiento de sus datos. Es obligatorio para guardar.</span>
          <input v-model="autoriza" type="checkbox" />
        </label>

        <p v-if="advertencia" class="advertencia" role="status">{{ advertencia }}</p>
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
input[type='text'],
input[type='tel'] {
  width: 100%;
  box-sizing: border-box;
  margin-bottom: 16px;
  padding: 12px 16px;
  border: 0;
  border-radius: 999px;
  background: #fff;
  color: #0b2f6b;
  font-size: 1rem;
}
input::placeholder {
  color: #6b7c99;
}

.autorizacion {
  align-items: center;
  gap: 12px;
  margin: 4px 0 0;
  padding: 12px 14px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.9);
  color: #0b2f6b;
  font-size: 0.9rem;
  font-weight: 500;
  line-height: 1.4;
  cursor: pointer;
}
.autorizacion svg {
  flex: none;
  color: #1d4e9d;
}
.autorizacion span {
  flex: 1;
}
.autorizacion input {
  width: 20px;
  height: 20px;
  flex: none;
  accent-color: #f9730c;
}

.advertencia {
  margin: 12px 0 0;
  padding: 10px 12px;
  border-left: 3px solid #f9730c;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.14);
  font-size: 0.9rem;
  line-height: 1.4;
}
.error {
  margin: 12px 0 0;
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
button:focus-visible,
.autorizacion:has(input:focus-visible) {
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
