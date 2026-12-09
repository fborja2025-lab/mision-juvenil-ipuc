<script setup>
import { ref, watch, nextTick } from 'vue'
import { BookOpen, Pencil, Type, AlignLeft, FileText, Upload, X, Save } from '@lucide/vue'

const MAX_TITULO = 80
const MAX_DESCRIPCION = 400
const MAX_PDF = 10 * 1024 * 1024

const props = defineProps({
  abierto: Boolean,
  tema: { type: Object, default: null },
  guardando: Boolean,
  errorServidor: { type: String, default: '' },
})
const emit = defineEmits(['cerrar', 'guardar'])

const titulo = ref('')
const descripcion = ref('')
const archivo = ref(null)
const quitarGuia = ref(false)
const error = ref('')
const campoTitulo = ref(null)
const campoArchivo = ref(null)

watch(
  () => props.abierto,
  async (abierto) => {
    if (!abierto) return
    titulo.value = props.tema?.titulo ?? ''
    descripcion.value = props.tema?.descripcion ?? ''
    archivo.value = null
    quitarGuia.value = false
    error.value = ''
    await nextTick()
    campoTitulo.value?.focus()
  },
)

function elegirArchivo(evento) {
  const elegido = evento.target.files[0]
  error.value = ''
  archivo.value = null
  if (!elegido) return
  if (elegido.type !== 'application/pdf') {
    error.value = 'El archivo debe ser un PDF.'
    evento.target.value = ''
    return
  }
  if (elegido.size > MAX_PDF) {
    error.value = 'El PDF no puede pesar más de 10 MB.'
    evento.target.value = ''
    return
  }
  archivo.value = elegido
  quitarGuia.value = false
}

function enviar() {
  const t = titulo.value.trim()
  const d = descripcion.value.trim()
  if (!t || !d) {
    error.value = 'Escribe el título y de qué trata el tema.'
    return
  }
  if (t.length > MAX_TITULO) {
    error.value = `El título no puede pasar de ${MAX_TITULO} caracteres.`
    return
  }
  if (d.length > MAX_DESCRIPCION) {
    error.value = `La descripción no puede pasar de ${MAX_DESCRIPCION} caracteres.`
    return
  }
  error.value = ''
  emit('guardar', {
    titulo: t,
    descripcion: d,
    archivo: archivo.value,
    quitarGuia: quitarGuia.value,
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
        aria-labelledby="tema-titulo"
        novalidate
        @submit.prevent="enviar"
        @keydown.esc="emit('cerrar')"
      >
        <header class="encabezado">
          <span class="icono">
            <component :is="tema ? Pencil : BookOpen" :size="22" aria-hidden="true" />
          </span>
          <div class="titulos">
            <h2 id="tema-titulo">{{ tema ? 'Editar tema' : 'Registrar tema' }}</h2>
            <p>
              {{ tema ? 'Actualiza la información del tema' : 'Completa la información del tema' }}
            </p>
          </div>
          <button type="button" class="cerrar" aria-label="Cerrar" @click="emit('cerrar')">
            <X :size="20" aria-hidden="true" />
          </button>
        </header>

        <label for="t-titulo"><Type :size="16" aria-hidden="true" /> Título del tema</label>
        <input
          id="t-titulo"
          ref="campoTitulo"
          v-model="titulo"
          type="text"
          :maxlength="MAX_TITULO"
          placeholder="La oración"
          autocomplete="off"
        />

        <label for="t-descripcion"><AlignLeft :size="16" aria-hidden="true" /> De qué trata</label>
        <textarea
          id="t-descripcion"
          v-model="descripcion"
          rows="4"
          :maxlength="MAX_DESCRIPCION"
          placeholder="Resumen corto del tema"
        ></textarea>

        <label for="t-archivo">
          <FileText :size="16" aria-hidden="true" /> Guía en PDF (opcional)
        </label>
        <input
          id="t-archivo"
          ref="campoArchivo"
          class="archivo-nativo"
          type="file"
          accept="application/pdf"
          @change="elegirArchivo"
        />
        <button type="button" class="elegir" @click="campoArchivo?.click()">
          <Upload :size="18" aria-hidden="true" />
          <span>{{ archivo ? archivo.name : tema?.archivoPath ? 'Reemplazar PDF' : 'Elegir PDF' }}</span>
        </button>
        <p class="pista">Solo PDF, máximo 10 MB.</p>

        <label v-if="tema?.archivoPath && !archivo" class="quitar">
          <input v-model="quitarGuia" type="checkbox" /> Quitar la guía actual
        </label>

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
  color: #fff;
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
textarea {
  width: 100%;
  box-sizing: border-box;
  margin-bottom: 16px;
  padding: 12px 16px;
  border: 0;
  background: #fff;
  color: #0b2f6b;
  font-family: inherit;
  font-size: 1rem;
}
input[type='text'] {
  border-radius: 999px;
}
textarea {
  border-radius: 22px;
  resize: vertical;
  min-height: 96px;
}
input::placeholder,
textarea::placeholder {
  color: #6b7c99;
}

.archivo-nativo {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.elegir {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  box-sizing: border-box;
  margin-bottom: 6px;
  padding: 12px 16px;
  border: 1px dashed rgba(255, 255, 255, 0.6);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  color: #fff;
  font-family: inherit;
  font-size: 1rem;
  cursor: pointer;
  transition: background 0.15s;
}
.elegir span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.elegir:hover {
  background: rgba(255, 255, 255, 0.22);
}
.pista {
  margin: 0 0 16px 4px;
  font-size: 0.85rem;
  opacity: 0.9;
}
.quitar {
  gap: 8px;
  font-weight: 400;
  font-size: 0.9rem;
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
textarea:focus-visible,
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
