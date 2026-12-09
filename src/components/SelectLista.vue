<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { ChevronDown, Check } from '@lucide/vue'

// Lista desplegable genérica: opciones = [{ valor, etiqueta, color? }]
const props = defineProps({
  modelValue: { type: String, default: '' },
  opciones: { type: Array, required: true },
  labelledBy: { type: String, default: '' },
  idBase: { type: String, default: 'lista' },
  placeholder: { type: String, default: 'Elegir' },
})
const emit = defineEmits(['update:modelValue'])

const abierto = ref(false)
const activo = ref(0)
const raiz = ref(null)
const boton = ref(null)

const actual = computed(() => props.opciones.find((o) => o.valor === props.modelValue) ?? null)
const idLista = computed(() => `${props.idBase}-lista`)
const idOpcion = (i) => `${props.idBase}-op-${i}`

let escrito = ''
let temporizador = null

function abrir() {
  activo.value = Math.max(0, props.opciones.findIndex((o) => o.valor === props.modelValue))
  abierto.value = true
}

function cerrar() {
  abierto.value = false
}

function elegir(valor) {
  emit('update:modelValue', valor)
  cerrar()
  boton.value?.focus()
}

function buscarEscrito(letra) {
  escrito += letra.toLowerCase()
  clearTimeout(temporizador)
  temporizador = setTimeout(() => {
    escrito = ''
  }, 600)
  const indice = props.opciones.findIndex((o) => o.etiqueta.toLowerCase().startsWith(escrito))
  if (indice >= 0) activo.value = indice
}

function teclas(evento) {
  const tecla = evento.key
  const total = props.opciones.length

  if (!abierto.value) {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(tecla)) {
      evento.preventDefault()
      abrir()
    }
    return
  }

  if (tecla === 'Escape') {
    // Cierra solo la lista, sin cerrar el panel que la contiene.
    evento.preventDefault()
    evento.stopPropagation()
    cerrar()
  } else if (tecla === 'ArrowDown') {
    evento.preventDefault()
    activo.value = (activo.value + 1) % total
  } else if (tecla === 'ArrowUp') {
    evento.preventDefault()
    activo.value = (activo.value - 1 + total) % total
  } else if (tecla === 'Home') {
    evento.preventDefault()
    activo.value = 0
  } else if (tecla === 'End') {
    evento.preventDefault()
    activo.value = total - 1
  } else if (tecla === 'Enter' || tecla === ' ') {
    evento.preventDefault()
    elegir(props.opciones[activo.value].valor)
  } else if (tecla === 'Tab') {
    cerrar()
  } else if (tecla.length === 1) {
    buscarEscrito(tecla)
  }
}

function clicFuera(evento) {
  if (raiz.value && !raiz.value.contains(evento.target)) cerrar()
}

onMounted(() => document.addEventListener('mousedown', clicFuera))
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', clicFuera)
  clearTimeout(temporizador)
})
</script>

<template>
  <div ref="raiz" class="selector">
    <div class="personalizado">
      <button
        ref="boton"
        type="button"
        class="campo"
        role="combobox"
        aria-haspopup="listbox"
        :aria-expanded="abierto"
        :aria-controls="idLista"
        :aria-labelledby="labelledBy || undefined"
        :aria-activedescendant="abierto ? idOpcion(activo) : undefined"
        @click="abierto ? cerrar() : abrir()"
        @keydown="teclas"
        @keyup.space.prevent
      >
        <span v-if="actual?.color" class="punto" :style="{ background: actual.color }"></span>
        <span class="valor" :class="{ vacio: !actual }">{{ actual ? actual.etiqueta : placeholder }}</span>
        <ChevronDown :size="18" class="flecha" :class="{ girada: abierto }" aria-hidden="true" />
      </button>

      <ul
        v-if="abierto"
        :id="idLista"
        class="lista"
        role="listbox"
        :aria-labelledby="labelledBy || undefined"
        @mousedown.prevent
      >
        <li
          v-for="(opcion, i) in opciones"
          :id="idOpcion(i)"
          :key="opcion.valor"
          role="option"
          :aria-selected="opcion.valor === modelValue"
          :class="{ elegida: opcion.valor === modelValue, activa: i === activo }"
          @click="elegir(opcion.valor)"
          @mousemove="activo = i"
        >
          <span v-if="opcion.color" class="punto" :style="{ background: opcion.color }"></span>
          <span class="texto">{{ opcion.etiqueta }}</span>
          <Check v-if="opcion.valor === modelValue" :size="17" aria-hidden="true" />
        </li>
      </ul>
    </div>

    <select
      class="nativo"
      :aria-labelledby="labelledBy || undefined"
      :value="modelValue"
      @change="emit('update:modelValue', $event.target.value)"
    >
      <option v-if="!actual" value="" disabled>{{ placeholder }}</option>
      <option v-for="opcion in opciones" :key="opcion.valor" :value="opcion.valor">
        {{ opcion.etiqueta }}
      </option>
    </select>
  </div>
</template>

<style scoped>
.selector {
  margin-bottom: 16px;
}
.personalizado {
  position: relative;
}

.campo {
  width: 100%;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border: 0;
  border-radius: 999px;
  background: #fff;
  color: #0b2f6b;
  font-size: 1rem;
  text-align: left;
  cursor: pointer;
}
.campo:hover {
  box-shadow: 0 0 0 3px rgba(249, 115, 12, 0.35);
}
.campo:focus-visible {
  outline: 3px solid #f9730c;
  outline-offset: 2px;
}
.valor {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.valor.vacio {
  color: #6b7c99;
}
.punto {
  width: 10px;
  height: 10px;
  flex: none;
  border-radius: 50%;
}
.flecha {
  flex: none;
  color: #1d4e9d;
  transition: transform 0.15s ease;
}
.flecha.girada {
  transform: rotate(180deg);
}

.lista {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  z-index: 10;
  max-height: 240px;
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
  padding: 11px 12px;
  border-radius: 12px;
  color: #0b2f6b;
  font-size: 1rem;
  cursor: pointer;
}
.lista li .texto {
  flex: 1;
  min-width: 0;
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

.nativo {
  display: none;
  width: 100%;
  box-sizing: border-box;
  padding: 12px 16px;
  border: 0;
  border-radius: 999px;
  background: #fff;
  color: #0b2f6b;
  font-size: 1rem;
}
.nativo:focus-visible {
  outline: 3px solid #f9730c;
  outline-offset: 2px;
}

/* En pantallas táctiles se usa el selector del teléfono */
@media (pointer: coarse) {
  .personalizado {
    display: none;
  }
  .nativo {
    display: block;
  }
}
</style>
