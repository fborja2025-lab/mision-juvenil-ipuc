<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { Search, Check } from '@lucide/vue'
import { normalizarTexto } from '../utils/validaciones'

// Buscador de personas: se escribe parte del nombre o del teléfono y se elige de la lista.
const props = defineProps({
  modelValue: { type: String, default: '' },
  personas: { type: Array, default: () => [] },
  labelledBy: { type: String, default: '' },
  idBase: { type: String, default: 'persona' },
  deshabilitado: Boolean,
})
const emit = defineEmits(['update:modelValue'])

const MAXIMO = 8

const texto = ref('')
const abierto = ref(false)
const activo = ref(0)
const raiz = ref(null)
const campo = ref(null)

const elegida = computed(() => props.personas.find((p) => p.id === props.modelValue) ?? null)
const idLista = computed(() => `${props.idBase}-lista`)
const idOpcion = (i) => `${props.idBase}-op-${i}`

const coincidencias = computed(() => {
  const buscado = normalizarTexto(texto.value)
  // Si el texto es el nombre ya elegido, se muestra la lista completa para poder cambiar de persona.
  const sinFiltro = !buscado || (elegida.value && texto.value === elegida.value.nombre)
  const lista = sinFiltro
    ? props.personas
    : props.personas.filter((p) =>
        [p.nombre, p.telefono].some((c) => normalizarTexto(c).includes(buscado)),
      )
  return lista.slice(0, MAXIMO)
})

watch(
  () => props.modelValue,
  () => {
    texto.value = elegida.value?.nombre ?? ''
  },
  { immediate: true },
)
watch(
  () => props.personas,
  () => {
    if (elegida.value) texto.value = elegida.value.nombre
  },
)

function escribir(evento) {
  texto.value = evento.target.value
  if (props.modelValue) emit('update:modelValue', '')
  activo.value = 0
  abierto.value = true
}

function abrir() {
  if (props.deshabilitado) return
  activo.value = 0
  abierto.value = true
}

function elegir(persona) {
  emit('update:modelValue', persona.id)
  texto.value = persona.nombre
  abierto.value = false
}

function teclas(evento) {
  const tecla = evento.key
  if (!abierto.value) {
    if (tecla === 'ArrowDown') {
      evento.preventDefault()
      abrir()
    }
    return
  }
  const total = coincidencias.value.length
  if (tecla === 'Escape') {
    evento.preventDefault()
    evento.stopPropagation()
    abierto.value = false
  } else if (tecla === 'ArrowDown' && total) {
    evento.preventDefault()
    activo.value = (activo.value + 1) % total
  } else if (tecla === 'ArrowUp' && total) {
    evento.preventDefault()
    activo.value = (activo.value - 1 + total) % total
  } else if (tecla === 'Enter') {
    // Con la lista abierta, Enter elige y no envía el formulario.
    evento.preventDefault()
    if (total) elegir(coincidencias.value[activo.value])
  } else if (tecla === 'Tab') {
    abierto.value = false
  }
}

function clicFuera(evento) {
  if (raiz.value && !raiz.value.contains(evento.target)) abierto.value = false
}

function salirFoco(evento) {
  if (abierto.value && raiz.value && !raiz.value.contains(evento.relatedTarget)) abierto.value = false
}

function enfocar() {
  campo.value?.focus()
}
defineExpose({ enfocar })

onMounted(() => document.addEventListener('mousedown', clicFuera))
onBeforeUnmount(() => document.removeEventListener('mousedown', clicFuera))
</script>

<template>
  <div ref="raiz" class="buscador-persona" @focusout="salirFoco">
    <div class="caja" :class="{ bloqueada: deshabilitado }">
      <input
        :id="`${idBase}-campo`"
        ref="campo"
        type="text"
        role="combobox"
        autocomplete="off"
        placeholder="Buscar por nombre o teléfono"
        aria-autocomplete="list"
        :aria-expanded="abierto"
        :aria-controls="idLista"
        :aria-labelledby="labelledBy || undefined"
        :aria-activedescendant="abierto && coincidencias.length ? idOpcion(activo) : undefined"
        :value="texto"
        :readonly="deshabilitado"
        @input="escribir"
        @mousedown="abrir"
        @keydown="teclas"
      />
      <Search :size="18" class="lupa" aria-hidden="true" />
    </div>

    <ul v-if="abierto" :id="idLista" class="lista" role="listbox" @mousedown.prevent>
      <li v-if="!coincidencias.length" class="vacio" role="presentation">
        No hay personas con ese nombre o teléfono.
      </li>
      <li
        v-for="(persona, i) in coincidencias"
        :id="idOpcion(i)"
        :key="persona.id"
        role="option"
        :aria-selected="persona.id === modelValue"
        :class="{ elegida: persona.id === modelValue, activa: i === activo }"
        @click="elegir(persona)"
        @mousemove="activo = i"
      >
        <span class="texto">
          <span class="nombre">{{ persona.nombre }}</span>
          <span v-if="persona.telefono" class="telefono">{{ persona.telefono }}</span>
        </span>
        <Check v-if="persona.id === modelValue" :size="17" aria-hidden="true" />
      </li>
    </ul>
  </div>
</template>

<style scoped>
.buscador-persona {
  position: relative;
  margin-bottom: 16px;
}
.caja {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 16px;
  border-radius: 999px;
  background: #fff;
  color: #1d4e9d;
}
.caja.bloqueada {
  background: rgba(255, 255, 255, 0.82);
}
.caja input {
  flex: 1;
  min-width: 0;
  padding: 12px 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: #0b2f6b;
  font-size: 1rem;
}
.caja input::placeholder {
  color: #6b7c99;
}
.caja:focus-within {
  outline: 3px solid #f9730c;
  outline-offset: 2px;
}
.lupa {
  flex: none;
}

.lista {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  z-index: 10;
  max-height: 260px;
  margin: 0;
  padding: 6px;
  overflow-y: auto;
  list-style: none;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 14px 30px rgba(5, 20, 60, 0.35);
}
.lista li {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  color: #0b2f6b;
  cursor: pointer;
}
.lista li .texto {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.nombre {
  font-size: 1rem;
}
.telefono {
  color: #4a5f86;
  font-size: 0.85rem;
}
.lista li.activa {
  background: #f1f5fb;
}
.lista li.elegida {
  background: #e6eefb;
  color: #1d4e9d;
  font-weight: 600;
}
.lista li svg {
  flex: none;
  color: #1d4e9d;
}
.lista li.vacio {
  color: #4a5f86;
  font-size: 0.92rem;
  cursor: default;
}
</style>
