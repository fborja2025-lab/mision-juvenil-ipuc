<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { Users, Plus, Search, ChevronLeft, ChevronRight } from '@lucide/vue'
import PersonaFila from '../components/PersonaFila.vue'
import PersonaPanel from '../components/PersonaPanel.vue'
import ConfirmarDialogo from '../components/ConfirmarDialogo.vue'
import { ESTADOS, ORDEN } from '../utils/estados'
import { normalizarTexto } from '../utils/validaciones'
import { esAdmin } from '../services/sesion'
import {
  listarPersonas,
  crearPersona,
  actualizarPersona,
  eliminarPersona,
} from '../services/personas'

const POR_PAGINA = 8

const personas = ref([])
const cargando = ref(true)
const errorCarga = ref('')

const busqueda = ref('')
const filtro = ref('todos')
const pagina = ref(1)

const panelAbierto = ref(false)
const personaEditando = ref(null)
const guardando = ref(false)
const errorGuardar = ref('')

const aEliminar = ref(null)
const eliminando = ref(false)

const aviso = ref('')
let temporizadorAviso = null

const filtros = computed(() => [
  { clave: 'todos', etiqueta: 'Todos', total: personas.value.length },
  ...ORDEN.map((clave) => ({
    clave,
    etiqueta: ESTADOS[clave].plural,
    total: personas.value.filter((p) => p.estado === clave).length,
  })),
])

const filtradas = computed(() => {
  const texto = normalizarTexto(busqueda.value)
  return personas.value.filter((p) => {
    if (filtro.value !== 'todos' && p.estado !== filtro.value) return false
    if (!texto) return true
    return [p.nombre, p.telefono, p.direccion].some((campo) => normalizarTexto(campo).includes(texto))
  })
})

const totalPaginas = computed(() => Math.max(1, Math.ceil(filtradas.value.length / POR_PAGINA)))

const visibles = computed(() => {
  const inicio = (pagina.value - 1) * POR_PAGINA
  return filtradas.value.slice(inicio, inicio + POR_PAGINA)
})

const mensajeVacio = computed(() =>
  personas.value.length
    ? 'No encontramos personas con ese filtro o búsqueda.'
    : 'Aún no hay personas registradas. Pulsa Registrar para agregar la primera.',
)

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
  }, 2500)
}

async function cargar() {
  errorCarga.value = ''
  try {
    personas.value = await listarPersonas()
  } catch {
    errorCarga.value = 'No se pudo cargar la lista. Revisa tu conexión e inténtalo de nuevo.'
  } finally {
    cargando.value = false
  }
}

function abrirNuevo() {
  personaEditando.value = null
  errorGuardar.value = ''
  panelAbierto.value = true
}

function abrirEditar(persona) {
  personaEditando.value = persona
  errorGuardar.value = ''
  panelAbierto.value = true
}

async function guardar(datos) {
  guardando.value = true
  errorGuardar.value = ''
  try {
    if (personaEditando.value) {
      await actualizarPersona(personaEditando.value.id, datos)
      mostrarAviso('Cambios guardados')
    } else {
      await crearPersona(datos)
      pagina.value = 1
      mostrarAviso('Persona registrada')
    }
    panelAbierto.value = false
    await cargar()
  } catch {
    errorGuardar.value = 'No se pudo guardar. Inténtalo de nuevo.'
  } finally {
    guardando.value = false
  }
}

async function confirmarEliminar() {
  eliminando.value = true
  try {
    await eliminarPersona(aEliminar.value.id)
    mostrarAviso('Persona eliminada')
    await cargar()
  } catch {
    mostrarAviso('No se pudo eliminar. Solo un administrador puede hacerlo.')
  } finally {
    aEliminar.value = null
    eliminando.value = false
  }
}

onMounted(cargar)
</script>

<template>
  <main class="simpa">
    <header class="cabecera">
      <span class="icono-cabecera" aria-hidden="true"><Users :size="26" /></span>
      <div class="titulos">
        <h1>Simpatizantes</h1>
        <p>
          {{ personas.length }}
          {{ personas.length === 1 ? 'persona registrada' : 'personas registradas' }}
        </p>
      </div>
      <button type="button" class="registrar" @click="abrirNuevo">
        <Plus :size="18" aria-hidden="true" /> Registrar
      </button>
    </header>

    <label class="buscador">
      <Search :size="18" aria-hidden="true" />
      <input
        v-model="busqueda"
        type="search"
        placeholder="Buscar por nombre, teléfono o dirección"
        aria-label="Buscar personas"
      />
    </label>

    <div class="filtros" role="group" aria-label="Filtrar por estado">
      <button
        v-for="f in filtros"
        :key="f.clave"
        type="button"
        :class="{ activo: filtro === f.clave }"
        :aria-pressed="filtro === f.clave"
        @click="filtro = f.clave"
      >
        {{ f.etiqueta }} {{ f.total }}
      </button>
    </div>

    <p v-if="cargando" class="mensaje">Cargando…</p>
    <p v-else-if="errorCarga" class="mensaje error" role="alert">{{ errorCarga }}</p>
    <p v-else-if="!visibles.length" class="mensaje">{{ mensajeVacio }}</p>

    <template v-else>
      <ul class="lista">
        <li v-for="persona in visibles" :key="persona.id">
          <PersonaFila
            :persona="persona"
            :puede-eliminar="esAdmin"
            @editar="abrirEditar"
            @eliminar="aEliminar = $event"
          />
        </li>
      </ul>

      <nav class="paginacion" aria-label="Paginación">
        <button
          type="button"
          aria-label="Página anterior"
          :disabled="pagina === 1"
          @click="pagina--"
        >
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

    <button type="button" class="fab" aria-label="Registrar persona" @click="abrirNuevo">
      <Plus :size="28" aria-hidden="true" />
    </button>

    <PersonaPanel
      :abierto="panelAbierto"
      :persona="personaEditando"
      :existentes="personas"
      :guardando="guardando"
      :error-servidor="errorGuardar"
      @cerrar="panelAbierto = false"
      @guardar="guardar"
    />

    <ConfirmarDialogo
      :abierto="!!aEliminar"
      titulo="¿Eliminar persona?"
      :mensaje="
        aEliminar
          ? `Se eliminará a ${aEliminar.nombre} y también sus visitas registradas. Esta acción no se puede deshacer.`
          : ''
      "
      :cargando="eliminando"
      @confirmar="confirmarEliminar"
      @cancelar="aEliminar = null"
    />

    <p v-if="aviso" class="aviso" role="status">{{ aviso }}</p>
  </main>
</template>

<style scoped>
.simpa {
  max-width: 1200px;
  margin: 0 auto;
  padding: 28px 24px 56px;
  color: #0b2f6b;
}

.cabecera {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 18px;
}
.icono-cabecera {
  width: 54px;
  height: 54px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #e6eefb;
  color: #1d4e9d;
}
.titulos {
  flex: 1;
}
.titulos h1 {
  margin: 0;
  font-size: 2rem;
  line-height: 1.1;
}
.titulos p {
  margin: 4px 0 0;
  color: #4a5f86;
}
.registrar {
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
.registrar:hover {
  background: #0b2f6b;
}
.registrar:active {
  transform: scale(0.97);
}

/* Botón redondo flotante: solo se ve en el celular */
.fab {
  display: none;
  position: fixed;
  right: 20px;
  bottom: 96px;
  z-index: 900;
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
  transform: scale(0.94);
}

.buscador {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  padding: 0 18px;
  border: 1px solid #c9d5ea;
  border-radius: 999px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(11, 47, 107, 0.06);
  color: #1d4e9d;
}
.buscador:focus-within {
  border-color: #1d4e9d;
  box-shadow: 0 0 0 3px rgba(29, 78, 157, 0.15);
}
.buscador input {
  flex: 1;
  min-width: 0;
  padding: 13px 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: #0b2f6b;
  font-size: 1rem;
}

.filtros {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 18px;
}
.filtros button {
  padding: 8px 16px;
  border: 1px solid #c9d5ea;
  border-radius: 999px;
  background: #fff;
  color: #0b2f6b;
  font-size: 0.95rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}
.filtros button:hover {
  background: #eef3fb;
}
.filtros button.activo {
  border-color: #1d4e9d;
  background: #1d4e9d;
  color: #fff;
}

.lista {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.paginacion {
  display: flex;
  gap: 8px;
  margin-top: 22px;
}
.paginacion button {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: #e6eefb;
  color: #1d4e9d;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
}
.paginacion button:hover:not(:disabled):not(.activa) {
  background: #d3e0f6;
}
.paginacion button.activa {
  background: #1d4e9d;
  color: #fff;
}
.paginacion button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.mensaje {
  padding: 36px 0;
  text-align: center;
  color: #4a5f86;
}
.mensaje.error {
  color: #b42318;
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

button:focus-visible {
  outline: 3px solid #f9730c;
  outline-offset: 2px;
}
.buscador input:focus-visible {
  outline: 0;
}

@media (max-width: 600px) {
  .simpa {
    padding: 20px 16px 120px;
  }
  .titulos h1 {
    font-size: 1.6rem;
  }

  /* En el celular se usa el botón redondo flotante */
  .registrar {
    display: none;
  }
  .fab {
    display: grid;
  }

  /* Filtros en una sola fila que se desliza. Llegan hasta el borde de la
     pantalla, así el siguiente filtro se ve cortado y se nota que se corre. */
  .filtros {
    flex-wrap: nowrap;
    overflow-x: auto;
    margin-left: -16px;
    margin-right: -16px;
    padding: 2px 16px 6px;
    scroll-snap-type: x proximity;
    scroll-padding-left: 16px;
    scrollbar-width: none;
  }
  .filtros::-webkit-scrollbar {
    display: none;
  }
  .filtros button {
    flex: none;
    scroll-snap-align: start;
  }
}
</style>