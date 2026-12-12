<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import {
  HeartHandshake,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  History,
} from '@lucide/vue'
import VisitaFila from '../components/VisitaFila.vue'
import VisitaPanel from '../components/VisitaPanel.vue'
import VisitaDetalle from '../components/VisitaDetalle.vue'
import ConfirmarDialogo from '../components/ConfirmarDialogo.vue'
import { ORDEN } from '../utils/estados'
import { normalizarTexto } from '../utils/validaciones'
import { formatearFecha, haceDiasISO, inicioMesISO, inicioSemanaISO } from '../utils/fechas'
import { esAdmin, sesion } from '../services/sesion'
import { listarPersonas, actualizarEstadoPersona } from '../services/personas'
import {
  listarVisitas,
  crearVisita,
  actualizarVisita,
  eliminarVisita,
  listarEquipo,
  listarTemas,
} from '../services/visitas'

const POR_PAGINA = 8
const DIAS_SIN_VISITA = 30

const visitas = ref([])
const personas = ref([])
const equipo = ref([])
const temas = ref([])
const cargando = ref(true)
const errorCarga = ref('')

const busqueda = ref('')
const filtro = ref('todas')
const verPendientes = ref(false)
const orden = ref({ campo: 'fecha', dir: 'desc' })
const pagina = ref(1)

const panelAbierto = ref(false)
const visitaEditando = ref(null)
const personaInicialId = ref('')
const guardando = ref(false)
const errorGuardar = ref('')

const detalleAbierto = ref(false)
const visitaDetalle = ref(null)

const aEliminar = ref(null)
const eliminando = ref(false)

const aviso = ref('')
let temporizadorAviso = null

const usuarioId = computed(() => sesion.value?.user?.id ?? '')

const personasPanel = computed(() =>
  personas.value
    .map((p) => ({ id: p.id, nombre: p.nombre, telefono: p.telefono, estado: p.estado }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
)

// Personas que llevan más de 30 días sin visita (o que nunca han tenido una y se registraron hace más de 30 días)
const pendientes = computed(() => {
  const limite = haceDiasISO(DIAS_SIN_VISITA)
  return personas.value.filter((p) => {
    const referencia = p.ultimaVisita ?? (p.creado_en ? p.creado_en.slice(0, 10) : null)
    return referencia && referencia < limite
  })
})

const nombresPendientes = computed(() => {
  const nombres = pendientes.value.map((p) => p.nombre)
  const resto = nombres.length - 2
  return nombres.slice(0, 2).join(', ') + (resto > 0 ? ` y ${resto} más` : '')
})

const filas = computed(() =>
  verPendientes.value
    ? pendientes.value.map((p) => ({
        id: `pendiente-${p.id}`,
        personaId: p.id,
        personaNombre: p.nombre,
        estado: p.estado,
        fecha: p.ultimaVisita,
        temaTitulo: null,
        pendiente: true,
      }))
    : visitas.value,
)

const filtros = computed(() => {
  const semana = inicioSemanaISO()
  const mes = inicioMesISO()
  return [
    { clave: 'todas', etiqueta: 'Todas', total: visitas.value.length },
    {
      clave: 'semana',
      etiqueta: 'Esta semana',
      total: visitas.value.filter((v) => v.fecha >= semana).length,
    },
    {
      clave: 'mes',
      etiqueta: 'Este mes',
      total: visitas.value.filter((v) => v.fecha >= mes).length,
    },
  ]
})

const filtradas = computed(() => {
  const texto = normalizarTexto(busqueda.value)
  const desde =
    verPendientes.value || filtro.value === 'todas'
      ? null
      : filtro.value === 'semana'
        ? inicioSemanaISO()
        : inicioMesISO()

  return filas.value.filter((f) => {
    if (desde && f.fecha < desde) return false
    if (!texto) return true
    return [f.personaNombre, f.lugar, f.temaTitulo, f.hechaPorNombre].some((campo) =>
      normalizarTexto(campo).includes(texto),
    )
  })
})

function valorOrden(fila, campo) {
  if (campo === 'persona') return normalizarTexto(fila.personaNombre)
  if (campo === 'estado') return ORDEN.indexOf(fila.estado)
  if (campo === 'tema') return normalizarTexto(fila.temaTitulo)
  return fila.fecha ?? ''
}

const ordenadas = computed(() => {
  const { campo, dir } = orden.value
  const factor = dir === 'asc' ? 1 : -1
  return [...filtradas.value].sort((a, b) => {
    const x = valorOrden(a, campo)
    const y = valorOrden(b, campo)
    return x < y ? -factor : x > y ? factor : 0
  })
})

const totalPaginas = computed(() => Math.max(1, Math.ceil(ordenadas.value.length / POR_PAGINA)))

const visibles = computed(() => {
  const inicio = (pagina.value - 1) * POR_PAGINA
  return ordenadas.value.slice(inicio, inicio + POR_PAGINA)
})

const mensajeVacio = computed(() =>
  visitas.value.length
    ? 'No encontramos visitas con ese filtro o búsqueda.'
    : 'Aún no hay visitas registradas. Pulsa Registrar para agregar la primera.',
)

const columnas = [
  { clave: 'persona', etiqueta: 'Persona' },
  { clave: 'estado', etiqueta: 'Estado' },
  { clave: 'tema', etiqueta: 'Tema' },
  { clave: 'fecha', etiqueta: 'Fecha' },
]

function ariaOrden(clave) {
  if (orden.value.campo !== clave) return 'none'
  return orden.value.dir === 'asc' ? 'ascending' : 'descending'
}

function ordenarPor(clave) {
  if (orden.value.campo === clave) {
    orden.value = { campo: clave, dir: orden.value.dir === 'asc' ? 'desc' : 'asc' }
  } else {
    orden.value = { campo: clave, dir: clave === 'fecha' ? 'desc' : 'asc' }
  }
  pagina.value = 1
}

watch([busqueda, filtro, verPendientes], () => {
  pagina.value = 1
})
watch(totalPaginas, (total) => {
  if (pagina.value > total) pagina.value = total
})
watch(pendientes, (lista) => {
  if (!lista.length) verPendientes.value = false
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
    const [v, p, e, t] = await Promise.all([
      listarVisitas(),
      listarPersonas(),
      listarEquipo().catch(() => []),
      listarTemas().catch(() => []),
    ])
    visitas.value = v
    personas.value = p
    equipo.value = e
    temas.value = t
  } catch {
    errorCarga.value = 'No se pudo cargar la lista. Revisa tu conexión e inténtalo de nuevo.'
  } finally {
    cargando.value = false
  }
}

function abrirNueva(personaId = '') {
  visitaEditando.value = null
  personaInicialId.value = personaId
  errorGuardar.value = ''
  panelAbierto.value = true
}

function abrirEditar(visita) {
  visitaEditando.value = visita
  personaInicialId.value = ''
  errorGuardar.value = ''
  panelAbierto.value = true
}

// Detalle de una visita (hoja que sube desde abajo en el celular)
function abrirDetalle(visita) {
  visitaDetalle.value = visita
  detalleAbierto.value = true
}

function editarDesdeDetalle(visita) {
  detalleAbierto.value = false
  abrirEditar(visita)
}

function eliminarDesdeDetalle(visita) {
  detalleAbierto.value = false
  aEliminar.value = visita
}

async function guardar(datos) {
  guardando.value = true
  errorGuardar.value = ''
  const { estado, ...visita } = datos
  let aviso_final = ''
  try {
    if (visitaEditando.value) {
      await actualizarVisita(visitaEditando.value.id, visita)
      aviso_final = 'Cambios guardados'
    } else {
      await crearVisita(visita)
      pagina.value = 1
      aviso_final = 'Visita registrada'
    }
  } catch {
    errorGuardar.value = 'No se pudo guardar. Inténtalo de nuevo.'
    guardando.value = false
    return
  }

  if (estado) {
    try {
      await actualizarEstadoPersona(visita.persona_id, estado)
    } catch {
      aviso_final += ', pero no se pudo cambiar el estado de la persona'
    }
  }

  panelAbierto.value = false
  guardando.value = false
  mostrarAviso(aviso_final)
  await cargar()
}

async function confirmarEliminar() {
  eliminando.value = true
  try {
    await eliminarVisita(aEliminar.value.id)
    mostrarAviso('Visita eliminada')
    await cargar()
  } catch {
    mostrarAviso('No se pudo eliminar. Solo un administrador puede hacerlo.')
  } finally {
    aEliminar.value = null
    eliminando.value = false
  }
}

onMounted(cargar)
onBeforeUnmount(() => {
  clearTimeout(temporizadorAviso)
})
</script>

<template>
  <main class="visitas">
    <header class="cabecera">
      <span class="icono-cabecera" aria-hidden="true"><HeartHandshake :size="26" /></span>
      <div class="titulos">
        <h1>Visitas</h1>
        <p>
          {{ visitas.length }}
          {{ visitas.length === 1 ? 'visita registrada' : 'visitas registradas' }}
        </p>
      </div>
      <button type="button" class="registrar" @click="abrirNueva()">
        <Plus :size="18" aria-hidden="true" /> Registrar
      </button>
    </header>

    <section v-if="pendientes.length" class="alerta" role="status">
      <span class="alerta-icono" aria-hidden="true"><History :size="22" /></span>
      <span class="alerta-linea" aria-hidden="true"></span>
      <div class="alerta-texto">
        <p v-if="!verPendientes" class="alerta-titulo">
          {{ pendientes.length }}
          {{ pendientes.length === 1 ? 'persona lleva' : 'personas llevan' }} más de
          {{ DIAS_SIN_VISITA }} días sin visita
        </p>
        <p v-else class="alerta-titulo">
          Mostrando {{ pendientes.length }}
          {{ pendientes.length === 1 ? 'persona' : 'personas' }} sin visita en más de
          {{ DIAS_SIN_VISITA }} días
        </p>
        <p class="alerta-detalle">
          {{
            verPendientes
              ? 'Usa el menú de cada persona para registrar su visita.'
              : nombresPendientes
          }}
        </p>
      </div>
      <button
        type="button"
        class="alerta-boton"
        :aria-label="verPendientes ? 'Quitar filtro' : 'Ver quiénes'"
        @click="verPendientes = !verPendientes"
      >
        <template v-if="verPendientes">Quitar filtro</template>
        <template v-else>
          <span class="solo-escritorio">Ver quiénes</span>
          <ChevronRight class="solo-movil" :size="20" aria-hidden="true" />
        </template>
      </button>
    </section>

    <label class="buscador">
      <Search :size="18" aria-hidden="true" />
      <input
        v-model="busqueda"
        type="search"
        placeholder="Buscar por persona, lugar o tema"
        aria-label="Buscar visitas"
      />
    </label>

    <div v-if="!verPendientes" class="filtros" role="group" aria-label="Filtrar por fecha">
      <button
        v-for="f in filtros"
        :key="f.clave"
        type="button"
        :class="{ activo: filtro === f.clave }"
        :aria-pressed="filtro === f.clave"
        @click="filtro = f.clave"
      >
        {{ f.etiqueta }} ({{ f.total }})
      </button>
    </div>

    <p v-if="cargando" class="mensaje">Cargando…</p>
    <p v-else-if="errorCarga" class="mensaje error" role="alert">{{ errorCarga }}</p>
    <p v-else-if="!visibles.length" class="mensaje">{{ mensajeVacio }}</p>

    <template v-else>
      <div class="encabezado-tabla" role="row">
        <span
          v-for="c in columnas"
          :key="c.clave"
          role="columnheader"
          :aria-sort="ariaOrden(c.clave)"
        >
          <button type="button" :aria-label="`Ordenar por ${c.etiqueta.toLowerCase()}`" @click="ordenarPor(c.clave)">
            {{ c.etiqueta }} <ArrowUpDown :size="13" aria-hidden="true" />
          </button>
        </span>
        <span></span>
      </div>

      <ul class="lista">
        <li v-for="visita in visibles" :key="visita.id">
          <VisitaFila
            :visita="visita"
            :puede-eliminar="esAdmin"
            @ver="abrirDetalle"
            @editar="abrirEditar"
            @eliminar="aEliminar = $event"
            @registrar="abrirNueva($event.personaId)"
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

    <button type="button" class="fab" aria-label="Registrar visita" @click="abrirNueva()">
      <Plus :size="28" aria-hidden="true" />
    </button>

    <VisitaPanel
      :abierto="panelAbierto"
      :visita="visitaEditando"
      :persona-inicial-id="personaInicialId"
      :personas="personasPanel"
      :equipo="equipo"
      :temas="temas"
      :usuario-id="usuarioId"
      :guardando="guardando"
      :error-servidor="errorGuardar"
      @cerrar="panelAbierto = false"
      @guardar="guardar"
    />

    <VisitaDetalle
      :abierto="detalleAbierto"
      :visita="visitaDetalle"
      :puede-eliminar="esAdmin"
      @cerrar="detalleAbierto = false"
      @editar="editarDesdeDetalle"
      @eliminar="eliminarDesdeDetalle"
    />

    <ConfirmarDialogo
      :abierto="!!aEliminar"
      titulo="¿Eliminar visita?"
      :mensaje="
        aEliminar
          ? `Se eliminará la visita a ${aEliminar.personaNombre} del ${formatearFecha(aEliminar.fecha)}. Esta acción no se puede deshacer.`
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
.visitas {
  --columnas-visitas: minmax(0, 1.7fr) 130px 170px 96px 36px;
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

.alerta {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 14px;
  padding: 10px 18px 10px 10px;
  border: 1px solid #fbd3ad;
  border-radius: 16px;
  background: #fff3e6;
}
.alerta-icono {
  width: 42px;
  height: 42px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #fde0c4;
  color: #c2570a;
}
.alerta-linea {
  width: 2px;
  height: 30px;
  flex: none;
  border-radius: 2px;
  background: #f9730c;
}
.alerta-texto {
  flex: 1;
  min-width: 0;
}
.alerta-titulo {
  margin: 0;
  color: #7a3a07;
  font-size: 1rem;
  font-weight: 700;
}
.alerta-detalle {
  margin: 2px 0 0;
  color: #a2622c;
  font-size: 0.9rem;
}
.alerta-boton {
  display: inline-flex;
  align-items: center;
  padding: 6px 4px;
  border: 0;
  background: transparent;
  color: #c2570a;
  font-size: 0.95rem;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
}
.alerta-boton:hover {
  text-decoration: underline;
}
.solo-movil {
  display: none;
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
  border-color: #0b2f6b;
  background: #0b2f6b;
  color: #fff;
}

.encabezado-tabla {
  display: grid;
  grid-template-columns: var(--columnas-visitas);
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
  padding: 6px 16px 6px 70px;
  border-radius: 12px;
  background: #dde7f8;
}
.encabezado-tabla span:first-child {
  margin-left: -54px;
  padding-left: 54px;
}
.encabezado-tabla button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 0;
  border: 0;
  background: transparent;
  color: #4a5b7c;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  cursor: pointer;
}
.encabezado-tabla button:hover {
  color: #1d4e9d;
}
.encabezado-tabla [aria-sort='ascending'] button,
.encabezado-tabla [aria-sort='descending'] button {
  color: #0b2f6b;
}

.lista {
  display: flex;
  flex-direction: column;
  gap: 8px;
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

@media (max-width: 768px) {
  .visitas {
    padding: 20px 16px 120px;
  }
  .titulos h1 {
    font-size: 1.6rem;
  }
  .encabezado-tabla {
    display: none;
  }

  /* En el celular se usa el botón redondo flotante */
  .registrar {
    display: none;
  }
  .fab {
    display: grid;
  }

  /* Aviso de personas sin visita: una sola fila con flechita */
  .alerta {
    gap: 12px;
    padding: 10px 12px 10px 10px;
  }
  .alerta-linea {
    display: none;
  }
  .alerta-titulo {
    font-size: 0.95rem;
  }
  .solo-escritorio {
    display: none;
  }
  .solo-movil {
    display: block;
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