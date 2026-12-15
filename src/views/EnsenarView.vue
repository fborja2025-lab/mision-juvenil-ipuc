<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import {
  BookOpen,
  Search,
  Plus,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  FileText,
  Download,
  Pencil,
  Trash2,
  X,
  Lock,
} from '@lucide/vue'
import { sesion, esAdmin } from '../services/sesion'
import {
  listarTemas,
  crearTema,
  actualizarTema,
  eliminarTema,
  subirGuia,
  borrarGuia,
  urlGuia,
} from '../services/temas'
import { normalizarTexto } from '../utils/validaciones'
import ConfirmarDialogo from '../components/ConfirmarDialogo.vue'
import TemaPanel from '../components/TemaPanel.vue'
import { useHojaDeslizable } from '../composables/useHojaDeslizable'

const POR_PAGINA = 8

const temas = ref([])
const cargando = ref(true)
const errorCarga = ref('')

const busqueda = ref('')
const filtro = ref('todos') // 'todos' | 'usados' | 'sinUsar'
const pagina = ref(1)
const seleccionado = ref(null)

// Panel lateral (crear / editar)
const mostrandoForm = ref(false)
const editando = ref(null) // tema que se edita, o null si es nuevo
const errorForm = ref('')
const guardando = ref(false)

// Eliminar
const aEliminar = ref(null)
const eliminando = ref(false)

// Descarga
const descargando = ref(false)
const errorDescarga = ref('')

const aviso = ref('')
let temporizadorAviso

const conSesion = computed(() => !!sesion.value)
const usados = computed(() => temas.value.filter((t) => (t.usos ?? 0) > 0))
const sinUsar = computed(() => temas.value.filter((t) => (t.usos ?? 0) === 0))

const filtrados = computed(() => {
  let lista = temas.value
  if (conSesion.value && filtro.value === 'usados') lista = usados.value
  if (conSesion.value && filtro.value === 'sinUsar') lista = sinUsar.value
  const texto = normalizarTexto(busqueda.value)
  if (texto) {
    lista = lista.filter(
      (t) => normalizarTexto(t.titulo).includes(texto) || normalizarTexto(t.descripcion).includes(texto),
    )
  }
  return lista
})

const totalPaginas = computed(() => Math.max(1, Math.ceil(filtrados.value.length / POR_PAGINA)))
const visibles = computed(() => {
  const inicio = (pagina.value - 1) * POR_PAGINA
  return filtrados.value.slice(inicio, inicio + POR_PAGINA)
})

watch([busqueda, filtro], () => {
  pagina.value = 1
})
watch(totalPaginas, (total) => {
  if (pagina.value > total) pagina.value = total
})

function mostrarAviso(texto) {
  aviso.value = texto
  clearTimeout(temporizadorAviso)
  temporizadorAviso = setTimeout(() => {
    aviso.value = ''
  }, 2800)
}

async function cargar() {
  errorCarga.value = ''
  try {
    temas.value = await listarTemas({ conUsos: conSesion.value })
  } catch {
    errorCarga.value = 'No pudimos cargar los temas. Intenta de nuevo.'
  } finally {
    cargando.value = false
  }
}

onMounted(cargar)
// Al iniciar o cerrar sesión cambian los datos visibles (usos).
watch(conSesion, (activa) => {
  if (!activa) filtro.value = 'todos'
  cargar()
})

function numero(n) {
  return String(n).padStart(2, '0')
}

function textoUso(tema) {
  return tema.usos > 0
    ? `Usado en ${tema.usos} ${tema.usos === 1 ? 'visita' : 'visitas'}`
    : 'Sin usar'
}

function abrirTema(tema) {
  errorDescarga.value = ''
  seleccionado.value = tema
}

function cerrar() {
  seleccionado.value = null
}

// Arrastrar la barrita hacia abajo cierra el panel de detalle (solo celular)
const {
  estilo: estiloHoja,
  iniciar: iniciarHoja,
  mover: moverHoja,
  terminar: terminarHoja,
  reiniciar: reiniciarHoja,
} = useHojaDeslizable(cerrar, { retraso: 200 })

watch(seleccionado, (tema) => {
  if (tema) reiniciarHoja()
})

function abrirForm(tema = null) {
  editando.value = tema
  errorForm.value = ''
  mostrandoForm.value = true
}

function cerrarForm() {
  if (guardando.value) return
  mostrandoForm.value = false
}

function editarDesdePanel() {
  const tema = seleccionado.value
  cerrar()
  abrirForm(tema)
}

async function guardar({ titulo, descripcion, archivo, quitarGuia }) {
  if (guardando.value) return
  guardando.value = true
  errorForm.value = ''
  const anterior = editando.value
  const num = anterior ? anterior.numero : Math.max(0, ...temas.value.map((t) => t.numero)) + 1
  let rutaNueva = null
  try {
    if (archivo) rutaNueva = await subirGuia(archivo, num)

    if (anterior) {
      let archivoPath
      if (rutaNueva) archivoPath = rutaNueva
      else if (quitarGuia) archivoPath = null
      await actualizarTema(anterior.id, { titulo, descripcion, archivoPath })
      if (archivoPath !== undefined && anterior.archivoPath) await borrarGuia(anterior.archivoPath)
    } else {
      await crearTema({ numero: num, titulo, descripcion, archivoPath: rutaNueva })
    }

    mostrandoForm.value = false
    mostrarAviso(anterior ? 'Cambios guardados' : 'Tema registrado')
    await cargar()
  } catch (e) {
    if (rutaNueva) await borrarGuia(rutaNueva)
    errorForm.value =
      e?.code === '23505'
        ? 'Ese número de tema ya existe. Recarga la página e intenta de nuevo.'
        : e?.message || 'No se pudo guardar el tema.'
  } finally {
    guardando.value = false
  }
}

async function confirmarEliminar() {
  const tema = aEliminar.value
  if (!tema) return
  eliminando.value = true
  try {
    await eliminarTema(tema.id)
    await borrarGuia(tema.archivoPath)
    aEliminar.value = null
    cerrar()
    mostrarAviso('Tema eliminado')
    await cargar()
  } catch (e) {
    aEliminar.value = null
    mostrarAviso(e?.message || 'No se pudo eliminar el tema')
  } finally {
    eliminando.value = false
  }
}

async function descargar(tema) {
  descargando.value = true
  errorDescarga.value = ''
  try {
    const url = await urlGuia(tema.archivoPath)
    window.open(url, '_blank', 'noopener')
  } catch {
    errorDescarga.value = 'No se pudo abrir la guía. Intenta de nuevo.'
  } finally {
    descargando.value = false
  }
}
</script>

<template>
  <main class="contenedor">
    <header class="encabezado">
      <div class="titulo-bloque">
        <div class="icono"><BookOpen :size="28" aria-hidden="true" /></div>
        <div>
          <h1>Enseñar</h1>
          <p>{{ temas.length }} {{ temas.length === 1 ? 'tema registrado' : 'temas registrados' }}</p>
        </div>
      </div>
      <button v-if="esAdmin" type="button" class="btn-registrar" @click="abrirForm()">
        <Plus :size="18" aria-hidden="true" /> Registrar
      </button>
    </header>

    <button
      v-if="esAdmin && !seleccionado"
      type="button"
      class="fab"
      aria-label="Registrar tema"
      @click="abrirForm()"
    >
      <Plus :size="28" aria-hidden="true" />
    </button>

    <div class="barra">
      <label class="buscador">
        <Search :size="18" aria-hidden="true" />
        <input v-model="busqueda" type="text" placeholder="Buscar por tema o contenido..." />
      </label>
      <div class="filtros">
        <button type="button" :class="{ activo: filtro === 'todos' }" @click="filtro = 'todos'">
          Todos ({{ temas.length }})
        </button>
        <template v-if="conSesion">
          <button type="button" :class="{ activo: filtro === 'usados' }" @click="filtro = 'usados'">
            Usados ({{ usados.length }})
          </button>
          <button type="button" :class="{ activo: filtro === 'sinUsar' }" @click="filtro = 'sinUsar'">
            Sin usar ({{ sinUsar.length }})
          </button>
        </template>
      </div>
    </div>

    <p v-if="cargando" class="mensaje">Cargando…</p>
    <p v-else-if="errorCarga" class="mensaje error" role="alert">{{ errorCarga }}</p>
    <template v-else>
      <section class="temas">
        <article
          v-for="tema in visibles"
          :key="tema.id"
          class="tema"
          tabindex="0"
          role="button"
          @click="abrirTema(tema)"
          @keydown.enter.self="abrirTema(tema)"
          @keydown.space.self.prevent="abrirTema(tema)"
        >
          <div class="tema-cabeza">
            <span class="num">{{ numero(tema.numero) }}</span>
            <h2>{{ tema.titulo }}</h2>
            <ArrowRight class="ir" :size="20" aria-hidden="true" />
          </div>
          <p class="desc">{{ tema.descripcion }}</p>
          <div v-if="conSesion || tema.archivoPath" class="etiquetas">
            <span v-if="conSesion" class="etiqueta" :class="tema.usos > 0 ? 'et-uso' : 'et-sin'">
              {{ textoUso(tema) }}
            </span>
            <span v-if="tema.archivoPath" class="etiqueta et-pdf">
              <FileText :size="13" aria-hidden="true" /> Guía PDF
            </span>
          </div>
        </article>
        <p v-if="visibles.length === 0" class="vacio">
          {{ temas.length ? 'No hay temas que coincidan.' : 'Aún no hay temas registrados.' }}
        </p>
      </section>

      <nav v-if="totalPaginas > 1" class="paginacion" aria-label="Paginación">
        <button type="button" aria-label="Página anterior" :disabled="pagina === 1" @click="pagina--">
          <ChevronLeft :size="16" aria-hidden="true" />
        </button>
        <button
          v-for="n in totalPaginas"
          :key="n"
          type="button"
          :class="{ activa: n === pagina }"
          :aria-current="n === pagina ? 'page' : undefined"
          @click="pagina = n"
        >
          {{ n }}
        </button>
        <button
          type="button"
          aria-label="Página siguiente"
          :disabled="pagina === totalPaginas"
          @click="pagina++"
        >
          <ChevronRight :size="16" aria-hidden="true" />
        </button>
      </nav>
    </template>

    <!-- Panel: ver tema -->
    <div v-if="seleccionado" class="fondo" @click.self="cerrar" @keydown.esc="cerrar">
      <div
        class="panel"
        :style="estiloHoja"
        role="dialog"
        aria-modal="true"
        aria-label="Detalle del tema"
      >
        <span
          class="tirador"
          aria-hidden="true"
          @pointerdown="iniciarHoja"
          @pointermove="moverHoja"
          @pointerup="terminarHoja"
          @pointercancel="terminarHoja"
        ></span>
        <div class="panel-cabeza">
          <span class="num num-naranja">{{ numero(seleccionado.numero) }}</span>
          <h2>{{ seleccionado.titulo }}</h2>
          <button type="button" class="cerrar-x" aria-label="Cerrar" @click="cerrar">
            <X :size="18" aria-hidden="true" />
          </button>
        </div>
        <p class="etiqueta-panel">DE QUÉ TRATA</p>
        <p class="panel-desc">{{ seleccionado.descripcion }}</p>

        <div v-if="conSesion || seleccionado.archivoPath" class="panel-etiquetas">
          <span v-if="conSesion" class="etiqueta" :class="seleccionado.usos > 0 ? 'et-uso' : 'et-panel'">
            {{ textoUso(seleccionado) }}
          </span>
          <span v-if="seleccionado.archivoPath" class="etiqueta et-panel">
            <FileText :size="13" aria-hidden="true" /> Incluye guía PDF
          </span>
        </div>

        <p v-if="seleccionado.archivoPath && !conSesion" class="panel-login">
          <Lock :size="15" aria-hidden="true" />
          <RouterLink class="enlace-login" to="/login?volver=/ensenar">
            Inicia sesión para descargar la guía
          </RouterLink>
        </p>
        <p v-if="errorDescarga" class="error" role="alert">{{ errorDescarga }}</p>

        <div class="panel-botones">
          <button
            v-if="seleccionado.archivoPath && conSesion"
            type="button"
            class="btn btn-descargar"
            :disabled="descargando"
            @click="descargar(seleccionado)"
          >
            <Download :size="18" aria-hidden="true" />
            {{ descargando ? 'Abriendo…' : 'Descargar guía' }}
          </button>
          <template v-if="esAdmin">
            <button type="button" class="btn btn-editar" @click="editarDesdePanel">
              <Pencil :size="18" aria-hidden="true" /> Editar
            </button>
            <button type="button" class="btn btn-eliminar" @click="aEliminar = seleccionado">
              <Trash2 :size="18" aria-hidden="true" /> Eliminar
            </button>
          </template>
        </div>
      </div>
    </div>

    <TemaPanel
      :abierto="mostrandoForm"
      :tema="editando"
      :guardando="guardando"
      :error-servidor="errorForm"
      @cerrar="cerrarForm"
      @guardar="guardar"
    />

    <ConfirmarDialogo
      :abierto="!!aEliminar"
      titulo="¿Eliminar este tema?"
      mensaje="Las visitas que ya usaron este tema se conservan, pero quedarán sin tema. Esta acción no se puede deshacer."
      :cargando="eliminando"
      @confirmar="confirmarEliminar"
      @cancelar="aEliminar = null"
    />

    <p v-if="aviso" class="aviso" role="status">{{ aviso }}</p>
  </main>
</template>

<style scoped>
.contenedor {
  max-width: 1180px;
  margin: 0 auto;
  padding: 32px 24px 48px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.encabezado {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.titulo-bloque {
  display: flex;
  align-items: center;
  gap: 16px;
}
.icono {
  width: 54px;
  height: 54px;
  flex: none;
  border-radius: 50%;
  background: #e6eefb;
  color: #1d4e9d;
  display: grid;
  place-items: center;
}
h1 {
  margin: 0;
  font-size: 2rem;
  line-height: 1.1;
  color: #0b2f6b;
}
.titulo-bloque p {
  margin: 4px 0 0;
  color: #4a5f86;
}
.btn-registrar {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 22px;
  border: 0;
  border-radius: 999px;
  background: #1d4e9d;
  color: #fff;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s, transform 0.15s;
}
.btn-registrar:hover {
  background: #0b2f6b;
}
.btn-registrar:active {
  transform: scale(0.97);
}
.fab {
  display: none;
  position: fixed;
  right: 20px;
  bottom: 96px;
  z-index: 40;
  width: 60px;
  height: 60px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: #1d4e9d;
  color: #fff;
  box-shadow: 0 8px 20px rgba(11, 47, 107, 0.35);
  cursor: pointer;
  transition: background 0.15s, transform 0.15s;
}
.fab:hover {
  background: #0b2f6b;
}
.fab:active {
  transform: scale(0.93);
}
.barra {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  align-items: center;
}
.buscador {
  flex: 1;
  min-width: 240px;
  display: flex;
  align-items: center;
  gap: 10px;
  background: #fff;
  border: 1px solid #c9d6ec;
  border-radius: 999px;
  padding: 0 20px;
  color: #1d4e9d;
}
.buscador input {
  flex: 1;
  border: 0;
  outline: 0;
  padding: 14px 0;
  font-size: 16px;
  background: transparent;
}
.filtros {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.filtros button {
  background: #fff;
  color: #1d4e9d;
  border: 1px solid #c9d6ec;
  border-radius: 999px;
  padding: 10px 20px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s;
}
.filtros button:hover:not(.activo) {
  background: #e6edf9;
}
.filtros button.activo {
  background: #0b2f6b;
  color: #fff;
  border-color: #0b2f6b;
}

/* Tarjetas */
.temas {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
}
.tema {
  background: #fff;
  border: 1px solid #dbe4f3;
  border-radius: 20px;
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  cursor: pointer;
  transition: transform 0.15s, border-color 0.15s, box-shadow 0.15s;
}
.tema:hover {
  transform: translateY(-2px);
  border-color: #1d4e9d;
  box-shadow: 0 6px 16px rgba(29, 78, 157, 0.14);
}
.tema-cabeza {
  display: flex;
  align-items: center;
  gap: 12px;
}
.tema-cabeza h2 {
  flex: 1;
}
.num {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #1d4e9d;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  transition: background 0.15s;
}
.tema:hover .num {
  background: #f9730c;
}
.ir {
  flex: none;
  color: #f9730c;
  opacity: 0;
  transform: translateX(-4px);
  transition: opacity 0.15s, transform 0.15s;
}
.tema:hover .ir,
.tema:focus-visible .ir {
  opacity: 1;
  transform: none;
}
h2 {
  margin: 0;
  font-size: 19px;
  color: #0b2f6b;
}
.desc {
  margin: 0;
  color: #4f648c;
  line-height: 1.45;
}
.etiquetas,
.panel-etiquetas {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.etiqueta {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 11px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
}
.et-sin {
  background: #e6edf9;
  color: #3c5688;
}
.et-uso {
  background: #fff3e6;
  color: #9a4a08;
  border: 1px solid #fbd3ad;
}
.et-pdf {
  background: #e6edf9;
  color: #1d4e9d;
}
.vacio {
  grid-column: 1 / -1;
  text-align: center;
  color: #6b7fa3;
}
.mensaje {
  padding: 36px 0;
  text-align: center;
  color: #4f648c;
  margin: 0;
}
.mensaje.error {
  color: #b42318;
}

/* Paginación */
.paginacion {
  display: flex;
  gap: 8px;
}
.paginacion button {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: #dbe6f9;
  color: #1d4e9d;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
}
.paginacion button:hover:not(:disabled):not(.activa) {
  background: #c9daf5;
}
.paginacion button.activa {
  background: #1d4e9d;
  color: #fff;
}
.paginacion button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Panel de detalle */
.fondo {
  position: fixed;
  inset: 0;
  background: rgba(11, 47, 107, 0.45);
  display: grid;
  place-items: center;
  padding: 16px;
  z-index: 50;
  animation: aparecer 0.2s ease;
}
.panel {
  box-sizing: border-box;
  width: 100%;
  max-width: 520px;
  background: #1d4e9d;
  color: #fff;
  border-radius: 24px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-height: 90vh;
  overflow-y: auto;
  animation: entrar 0.2s ease;
}
.tirador {
  display: none;
}
@keyframes aparecer {
  from {
    opacity: 0;
  }
}
@keyframes entrar {
  from {
    opacity: 0;
    transform: scale(0.96);
  }
}
.panel-cabeza {
  display: flex;
  align-items: center;
  gap: 12px;
}
.panel-cabeza h2 {
  color: #fff;
  flex: 1;
}
.num-naranja {
  background: #f9730c;
}
.cerrar-x {
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  border: 0;
  border-radius: 50%;
  width: 36px;
  height: 36px;
  cursor: pointer;
  transition: background 0.15s;
}
.cerrar-x:hover {
  background: rgba(255, 255, 255, 0.32);
}
.etiqueta-panel {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: #ffb877;
}
.panel-desc {
  margin: 0;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 16px;
  padding: 16px;
  line-height: 1.5;
}
.et-panel {
  background: rgba(255, 255, 255, 0.18);
  color: #fff;
}
.panel-login {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}
.enlace-login {
  color: #fff;
  font-weight: 700;
  text-decoration: underline;
}
.panel-botones {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 4px;
}
.btn {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 22px;
  border: 1px solid transparent;
  border-radius: 999px;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s, color 0.15s, border-color 0.15s, transform 0.15s;
}
.btn:active {
  transform: scale(0.97);
}
.btn-descargar {
  flex: 1 1 100%;
  background: #f9730c;
  border-color: #f9730c;
  color: #fff;
}
.btn-descargar:hover:not(:disabled) {
  background: #d95f00;
  border-color: #d95f00;
}
.btn-descargar:disabled {
  opacity: 0.6;
  cursor: wait;
}
.btn-editar {
  background: #fff;
  border-color: #fff;
  color: #1d4e9d;
}
.btn-editar:hover {
  background: #dbe6f9;
  border-color: #dbe6f9;
}
.btn-eliminar {
  background: transparent;
  border-color: rgba(255, 255, 255, 0.65);
  color: #fff;
}
.btn-eliminar:hover {
  background: #fdecea;
  border-color: #fdecea;
  color: #b42318;
}
.error {
  margin: 0;
  background: rgba(249, 115, 12, 0.25);
  border-left: 3px solid #f9730c;
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 14px;
}
.aviso {
  position: fixed;
  bottom: 90px;
  left: 50%;
  z-index: 1300;
  transform: translateX(-50%);
  margin: 0;
  padding: 11px 22px;
  border-radius: 999px;
  background: #0b2f6b;
  color: #fff;
  font-weight: 600;
}
button:focus-visible,
.tema:focus-visible,
.enlace-login:focus-visible {
  outline: 3px solid #f9730c;
  outline-offset: 2px;
}
.buscador input:focus-visible {
  outline: 0;
}
@media (max-width: 768px) {
  .fondo {
    align-items: end;
    justify-items: stretch;
    padding: 0;
  }
  .panel {
    max-width: none;
    max-height: 85vh;
    border-radius: 28px 28px 0 0;
    padding: 12px 20px calc(24px + env(safe-area-inset-bottom, 0px));
    animation: subir 0.25s ease;
    transition: transform 0.2s ease;
  }
  /* Zona táctil amplia para arrastrar; la barrita es el ::after */
  .tirador {
    display: block;
    position: relative;
    align-self: stretch;
    height: 28px;
    margin: -12px -20px -8px;
    cursor: grab;
    touch-action: none;
  }
  .tirador:active {
    cursor: grabbing;
  }
  .tirador::after {
    content: '';
    position: absolute;
    top: 12px;
    left: 50%;
    width: 40px;
    height: 4px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.35);
    transform: translateX(-50%);
  }
  @keyframes subir {
    from {
      transform: translateY(100%);
    }
  }
  .temas {
    grid-template-columns: 1fr;
  }
  .contenedor {
    padding: 20px 16px 40px;
  }
}
@media (max-width: 600px) {
  .contenedor {
    padding-bottom: 120px;
  }
  h1 {
    font-size: 1.6rem;
  }
  .btn-registrar {
    display: none;
  }
  .fab {
    display: grid;
  }
}
</style>
