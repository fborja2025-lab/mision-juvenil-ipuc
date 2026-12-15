<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import {
  TrendingUp,
  Users,
  HeartHandshake,
  UserCheck,
  AlertCircle,
  CalendarRange,
  Tag,
  BookOpen,
  UsersRound,
  Download,
  ChevronDown,
  FileText,
  FileSpreadsheet,
  ArrowRight,
  X,
} from '@lucide/vue'
import { listarPersonas } from '../services/personas'
import { listarVisitas, listarTemas } from '../services/visitas'
import { ESTADOS } from '../utils/estados'
import { formatearFecha, hoyISO } from '../utils/fechas'
import { PERIODOS, calcularStats, etiquetaPeriodo, etiquetaCorta } from '../utils/stats'
import InformeStats from '../components/InformeStats.vue'
import { useHojaDeslizable } from '../composables/useHojaDeslizable'

const personas = ref([])
const visitas = ref([])
const temas = ref([])
const cargando = ref(true)
const errorCarga = ref('')

const periodo = ref('3m')
const menuAbierto = ref(false)
const verSinVisita = ref(false)

// Arrastrar la barrita hacia abajo cierra las hojas inferiores (solo celular)
const {
  estilo: estiloSV,
  iniciar: iniciarSV,
  mover: moverSV,
  terminar: terminarSV,
  reiniciar: reiniciarSV,
} = useHojaDeslizable(() => { verSinVisita.value = false }, { retraso: 200 })

const {
  estilo: estiloMenu,
  iniciar: iniciarMenu,
  mover: moverMenu,
  terminar: terminarMenu,
  reiniciar: reiniciarMenu,
} = useHojaDeslizable(() => { menuAbierto.value = false })

watch(verSinVisita, (abierto) => {
  if (abierto) reiniciarSV()
})
watch(menuAbierto, (abierto) => {
  if (abierto) reiniciarMenu()
})
const imprimiendo = ref(false)
const generandoExcel = ref(false)
const aviso = ref('')
let temporizadorAviso
let fondoAnterior = ''
const raizMenu = ref(null)
const scrollGrafica = ref(null)
const barraAbierta = ref(null) // índice de la barra con el globo abierto (para pantallas táctiles)
const MAX_GLOBO = 6

function alineacion(i, total) {
  if (i < 2) return 'izq'
  if (i >= total - 2) return 'der'
  return 'centro'
}

function resumenBarra(b) {
  if (!b.total) return `${b.rango}: sin visitas`
  return `${b.rango}: ${b.total} ${b.total === 1 ? 'visita' : 'visitas'}`
}

const stats = computed(() =>
  calcularStats({ personas: personas.value, visitas: visitas.value, periodo: periodo.value }),
)
const barraSeleccionada = computed(() =>
  barraAbierta.value === null ? null : stats.value.barras[barraAbierta.value] ?? null,
)
const unidadPlural = computed(() => (stats.value.unidad === 'semana' ? 'semanas' : 'meses'))

// En celular la gráfica se desliza dentro de su tarjeta y arranca en lo más reciente (a la derecha).
watch(
  () => [cargando.value, periodo.value],
  async () => {
    barraAbierta.value = null
    await nextTick()
    const el = scrollGrafica.value
    if (el) el.scrollLeft = el.scrollWidth
  },
  { flush: 'post' },
)
const periodoEtiqueta = computed(() => etiquetaPeriodo(periodo.value))
const totalEstados = computed(() => stats.value.estados.reduce((s, e) => s + e.total, 0))

function maximo(lista) {
  return Math.max(1, ...lista.map((i) => i.total))
}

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
    const [p, v, t] = await Promise.all([listarPersonas(), listarVisitas(), listarTemas()])
    personas.value = p
    visitas.value = v
    temas.value = t
  } catch {
    errorCarga.value = 'No pudimos cargar las estadísticas. Intenta de nuevo.'
  } finally {
    cargando.value = false
  }
}

function cerrarMenuFuera(e) {
  if (menuAbierto.value && raizMenu.value && !raizMenu.value.contains(e.target)) menuAbierto.value = false
  if (!e.target.closest?.('.col, .detalle-barra')) barraAbierta.value = null
}

onMounted(() => {
  fondoAnterior = document.body.style.background
  document.body.style.background = '#eef3fc'
  document.addEventListener('mousedown', cerrarMenuFuera)
  cargar()
})
onBeforeUnmount(() => {
  document.body.style.background = fondoAnterior
  document.removeEventListener('mousedown', cerrarMenuFuera)
  clearTimeout(temporizadorAviso)
})

async function descargarInforme() {
  menuAbierto.value = false
  imprimiendo.value = true
  await nextTick()
  // Espera a que el logo termine de cargar para que salga en el PDF.
  await Promise.all(
    [...document.querySelectorAll('.informe img')].map((img) =>
      img.decode ? img.decode().catch(() => {}) : Promise.resolve(),
    ),
  )
  window.addEventListener('afterprint', () => (imprimiendo.value = false), { once: true })
  window.print()
}

async function descargarDatos() {
  menuAbierto.value = false
  generandoExcel.value = true
  try {
    const { descargarExcel } = await import('../utils/exportarExcel')
    await descargarExcel({
      stats: stats.value,
      personas: personas.value,
      temas: temas.value,
      periodoEtiqueta: periodoEtiqueta.value,
    })
    mostrarAviso('Excel descargado')
  } catch {
    mostrarAviso('No se pudo generar el Excel')
  } finally {
    generandoExcel.value = false
  }
}
</script>

<template>
  <main class="stats">
    <header class="encabezado">
      <div class="titulo-bloque">
        <div class="icono"><TrendingUp :size="28" aria-hidden="true" /></div>
        <div>
          <h1>Stats</h1>
          <p>Cómo va el trabajo de la misión</p>
        </div>
      </div>

      <div ref="raizMenu" class="descarga">
        <button
          type="button"
          class="btn-informe"
          :class="{ ocupado: generandoExcel }"
          aria-haspopup="menu"
          aria-label="Descargar informe"
          :aria-expanded="menuAbierto"
          :disabled="cargando || !!errorCarga"
          @click="menuAbierto = !menuAbierto"
          @keydown.esc="menuAbierto = false"
        >
          <Download :size="18" aria-hidden="true" />
          <span class="txt">{{ generandoExcel ? 'Generando…' : 'Descargar informe' }}</span>
          <ChevronDown class="chev" :size="18" aria-hidden="true" />
        </button>
        <Transition name="velo">
          <div v-if="menuAbierto" class="menu-velo" @click="menuAbierto = false"></div>
        </Transition>
        <Transition name="hoja">
          <div
            v-if="menuAbierto"
            class="menu"
            :style="estiloMenu"
            role="menu"
            @keydown.esc="menuAbierto = false"
          >
            <span
              class="menu-asa"
              aria-hidden="true"
              @pointerdown="iniciarMenu"
              @pointermove="moverMenu"
              @pointerup="terminarMenu"
              @pointercancel="terminarMenu"
            ></span>
            <p class="menu-titulo">Descargar informe</p>
            <button type="button" role="menuitem" class="op op-pdf" @click="descargarInforme">
              <span class="oi"><FileText :size="20" aria-hidden="true" /></span>
              <span class="tx">
                <b>Informe en PDF</b>
                <small>Resumen completo del periodo, listo para compartir o imprimir</small>
              </span>
              <ArrowRight class="ir" :size="18" aria-hidden="true" />
            </button>
            <button type="button" role="menuitem" class="op op-xls" @click="descargarDatos">
              <span class="oi"><FileSpreadsheet :size="20" aria-hidden="true" /></span>
              <span class="tx">
                <b>Datos en Excel</b>
                <small>Visitas, personas y temas del periodo, para filtrar y analizar</small>
              </span>
              <ArrowRight class="ir" :size="18" aria-hidden="true" />
            </button>
          </div>
        </Transition>
      </div>
    </header>

    <div class="periodos" role="group" aria-label="Periodo">
      <button
        v-for="p in PERIODOS"
        :key="p.clave"
        type="button"
        :class="{ activo: periodo === p.clave }"
        :aria-pressed="periodo === p.clave"
        @click="periodo = p.clave"
      >
        {{ p.etiqueta }}
      </button>
    </div>

    <p v-if="cargando" class="mensaje">Cargando…</p>
    <p v-else-if="errorCarga" class="mensaje error" role="alert">{{ errorCarga }}</p>

    <template v-else>
      <section class="kpis">
        <div class="kpi">
          <span class="et"><Users :size="15" aria-hidden="true" /> Personas</span>
          <b>{{ stats.kpis.personas }}</b>
          <small>en Simpa</small>
        </div>
        <div class="kpi">
          <span class="et"><HeartHandshake :size="15" aria-hidden="true" /> Visitas</span>
          <b>{{ stats.kpis.visitas }}</b>
          <small>en el periodo</small>
        </div>
        <div class="kpi">
          <span class="et"><UserCheck :size="15" aria-hidden="true" /> Visitadas</span>
          <b>{{ stats.kpis.visitadas }}</b>
          <small>personas distintas</small>
        </div>
        <div class="kpi alerta">
          <span class="et"><AlertCircle :size="15" aria-hidden="true" /> Sin visita</span>
          <b>{{ stats.kpis.sinVisita }}</b>
          <button v-if="stats.kpis.sinVisita" type="button" class="ver" @click="verSinVisita = true">
            Ver quiénes
          </button>
          <small v-else>Todo al día</small>
        </div>
      </section>

      <section class="tarjeta">
        <h2><CalendarRange :size="17" aria-hidden="true" /> Visitas por {{ stats.unidad }}</h2>
        <p class="sub">
          <span class="sub-pc">La {{ stats.unidad === 'semana' ? 'semana' : 'mes' }} actual va en naranja</span>
          <span class="sub-movil">Desliza para ver {{ unidadPlural }} anteriores</span>
        </p>
        <p v-if="!stats.barras.length" class="vacio">No hay visitas en este periodo.</p>
        <template v-else>
          <div ref="scrollGrafica" class="grafica">
          <div class="grafica-in" :style="{ '--n': stats.barras.length }">
          <div
            class="barras"
            role="group"
            :aria-label="`Visitas por ${stats.unidad}`"
          >
            <div
              v-for="(b, i) in stats.barras"
              :key="b.inicio"
              class="col"
              :class="[{ hoy: b.actual, abierta: barraAbierta === i }, alineacion(i, stats.barras.length)]"
              tabindex="0"
              :aria-label="resumenBarra(b)"
              @click="barraAbierta = barraAbierta === i ? null : i"
              @keydown.esc="barraAbierta = null"
            >
              <span class="n">{{ b.total }}</span>
              <span class="b" :style="{ height: Math.max(b.alto, 2) + '%' }"></span>
              <div class="globo" role="tooltip">
                <div class="g-titulo">
                  {{ b.rango }}<span>{{ b.total }} {{ b.total === 1 ? 'visita' : 'visitas' }}</span>
                </div>
                <p v-if="!b.total" class="g-vacio">
                  {{ b.actual ? `Aún sin visitas ${stats.unidad === 'semana' ? 'esta semana' : 'este mes'}` : 'Sin visitas' }}
                </p>
                <template v-else>
                  <div v-for="v in b.visitas.slice(0, MAX_GLOBO)" :key="v.id" class="g-fila">
                    <span>{{ v.personaNombre }}</span><i>{{ etiquetaCorta(v.fecha) }}</i>
                  </div>
                  <p v-if="b.visitas.length > MAX_GLOBO" class="g-mas">y {{ b.visitas.length - MAX_GLOBO }} más</p>
                </template>
              </div>
            </div>
          </div>
          <div class="etiquetas" aria-hidden="true">
            <span v-for="b in stats.barras" :key="b.inicio">{{ b.etiqueta }}</span>
          </div>
          </div>
          </div>

          <!-- Celular: el detalle de la barra tocada se muestra bajo la gráfica -->
          <div v-if="barraSeleccionada" class="detalle-barra" role="status">
            <div class="g-titulo">
              {{ barraSeleccionada.rango }}
              <span>{{ barraSeleccionada.total }} {{ barraSeleccionada.total === 1 ? 'visita' : 'visitas' }}</span>
            </div>
            <p v-if="!barraSeleccionada.total" class="g-vacio">
              {{ barraSeleccionada.actual ? `Aún sin visitas ${stats.unidad === 'semana' ? 'esta semana' : 'este mes'}` : 'Sin visitas' }}
            </p>
            <template v-else>
              <div v-for="v in barraSeleccionada.visitas.slice(0, MAX_GLOBO)" :key="v.id" class="g-fila">
                <span>{{ v.personaNombre }}</span><i>{{ etiquetaCorta(v.fecha) }}</i>
              </div>
              <p v-if="barraSeleccionada.visitas.length > MAX_GLOBO" class="g-mas">
                y {{ barraSeleccionada.visitas.length - MAX_GLOBO }} más
              </p>
            </template>
          </div>
        </template>
      </section>

      <section class="tarjeta">
        <h2><Tag :size="17" aria-hidden="true" /> Estado de las personas</h2>
        <p class="sub">{{ totalEstados }} {{ totalEstados === 1 ? 'persona' : 'personas' }} en total</p>
        <div v-if="totalEstados" class="pila">
          <span
            v-for="e in stats.estados.filter((x) => x.total)"
            :key="e.clave"
            :style="{ flex: e.total, background: ESTADOS[e.clave].color }"
            :title="`${ESTADOS[e.clave].plural}: ${e.total}`"
          ></span>
        </div>
        <ul class="leyenda">
          <li v-for="e in stats.estados" :key="e.clave">
            <i :style="{ background: ESTADOS[e.clave].color }"></i>
            {{ ESTADOS[e.clave].plural }}<b>{{ e.total }}</b>
          </li>
        </ul>
      </section>

      <div class="dos">
        <section class="tarjeta">
          <h2><BookOpen :size="17" aria-hidden="true" /> Temas más usados</h2>
          <p class="sub">En el periodo</p>
          <p v-if="!stats.temas.length" class="vacio">Aún no hay visitas con tema.</p>
          <ol v-else class="ranking">
            <li v-for="(t, i) in stats.temas" :key="t.nombre">
              <span class="pos">{{ i + 1 }}</span>
              <span class="nom">
                {{ t.nombre }}
                <i class="pista"><i :style="{ width: (t.total / maximo(stats.temas)) * 100 + '%' }"></i></i>
              </span>
              <b>{{ t.total }}</b>
            </li>
          </ol>
        </section>

        <section class="tarjeta">
          <h2><UsersRound :size="17" aria-hidden="true" /> Visitas por persona del equipo</h2>
          <p class="sub">Quién ha hecho las visitas</p>
          <p v-if="!stats.equipo.length" class="vacio">Aún no hay visitas en este periodo.</p>
          <ol v-else class="ranking">
            <li v-for="(t, i) in stats.equipo" :key="t.nombre">
              <span class="pos">{{ i + 1 }}</span>
              <span class="nom">
                {{ t.nombre }}
                <i class="pista"><i :style="{ width: (t.total / maximo(stats.equipo)) * 100 + '%' }"></i></i>
              </span>
              <b>{{ t.total }}</b>
            </li>
          </ol>
        </section>
      </div>
    </template>

    <!-- Personas sin visita -->
    <div v-if="verSinVisita" class="fondo" @click.self="verSinVisita = false" @keydown.esc="verSinVisita = false">
      <div
        class="panel"
        :style="estiloSV"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sv-titulo"
      >
        <span
          class="tirador"
          aria-hidden="true"
          @pointerdown="iniciarSV"
          @pointermove="moverSV"
          @pointerup="terminarSV"
          @pointercancel="terminarSV"
        ></span>
        <div class="panel-cabeza">
          <div class="panel-titulos">
            <h2 id="sv-titulo">Sin visita hace más de 30 días</h2>
            <p class="panel-sub">
              {{ stats.sinVisita.length }}
              {{ stats.sinVisita.length === 1 ? 'persona necesita' : 'personas necesitan' }} una visita
            </p>
          </div>
          <button type="button" class="cerrar-x" aria-label="Cerrar" @click="verSinVisita = false">
            <X :size="18" aria-hidden="true" />
          </button>
        </div>
        <ul class="lista-sv">
          <li v-for="p in stats.sinVisita" :key="p.id">
            <span class="nombre">{{ p.nombre }}</span>
            <span class="estado">{{ ESTADOS[p.estado]?.etiqueta ?? p.estado }}</span>
            <span class="ultima">{{ p.ultimaVisita ? formatearFecha(p.ultimaVisita) : 'Nunca' }}</span>
          </li>
        </ul>
      </div>
    </div>

    <InformeStats
      v-if="imprimiendo"
      :stats="stats"
      :periodo-etiqueta="periodoEtiqueta"
      :generado="hoyISO()"
    />

    <p v-if="aviso" class="aviso" role="status">{{ aviso }}</p>
  </main>
</template>

<style scoped>
.stats {
  max-width: 1180px;
  margin: 0 auto;
  padding: 32px 24px 48px;
  color: #0b2f6b;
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
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: #e6edf9;
  color: #1d4e9d;
  display: grid;
  place-items: center;
}
h1 {
  margin: 0;
  font-size: 2.25rem;
  line-height: 1.1;
  color: #0b2f6b;
  font-family: inherit;
}
.titulo-bloque p {
  margin: 4px 0 0;
  color: #4f648c;
  font-family: inherit;
}

/* Botón y menú de descarga */
.descarga {
  position: relative;
}
.btn-informe {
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
.btn-informe:hover:not(:disabled) {
  background: #0b2f6b;
}
.btn-informe:active:not(:disabled) {
  transform: scale(0.97);
}
.btn-informe:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.menu-velo,
.menu-titulo {
  display: none;
}
.menu {
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
  z-index: 20;
  width: 340px;
  max-width: calc(100vw - 32px);
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  background: #fff;
  border: 1px solid #dbe4f3;
  border-radius: 18px;
  box-shadow: 0 8px 24px rgba(11, 47, 107, 0.16);
}
.op {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid transparent;
  border-radius: 14px;
  background: transparent;
  color: #0b2f6b;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}
.oi {
  width: 40px;
  height: 40px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 50%;
  transition: background 0.15s, color 0.15s;
}
.op-pdf .oi {
  background: #fff3e6;
  color: #9a4a08;
}
.op-xls .oi {
  background: #e6edf9;
  color: #1d4e9d;
}
.tx {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.tx b {
  font-size: 0.95rem;
}
.tx small {
  font-size: 0.8rem;
  line-height: 1.35;
  color: #4f648c;
}
.ir {
  flex: none;
  opacity: 0;
  transform: translateX(-4px);
  transition: opacity 0.15s, transform 0.15s;
}
.op-pdf .ir {
  color: #f9730c;
}
.op-xls .ir {
  color: #1d4e9d;
}
.op-pdf:hover,
.op-pdf:focus-visible {
  background: #fff3e6;
  border-color: #fbd3ad;
}
.op-pdf:hover .oi,
.op-pdf:focus-visible .oi {
  background: #f9730c;
  color: #fff;
}
.op-xls:hover,
.op-xls:focus-visible {
  background: #eef3fc;
  border-color: #c9d6ec;
}
.op-xls:hover .oi,
.op-xls:focus-visible .oi {
  background: #1d4e9d;
  color: #fff;
}
.op:hover .ir,
.op:focus-visible .ir {
  opacity: 1;
  transform: none;
}

/* Periodos */
.periodos {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin: 20px 0 16px;
}
.periodos button {
  padding: 9px 18px;
  border: 1px solid #c9d6ec;
  border-radius: 999px;
  background: #fff;
  color: #1d4e9d;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s;
}
.periodos button:hover:not(.activo) {
  background: #e6edf9;
}
.periodos button.activo {
  background: #0b2f6b;
  border-color: #0b2f6b;
  color: #fff;
}

/* Indicadores */
.kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 16px;
}
.kpi {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 16px 18px;
  background: #fff;
  border: 1px solid #dbe4f3;
  border-radius: 18px;
}
.kpi .et {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  color: #4f648c;
}
.kpi b {
  font-size: 2rem;
  line-height: 1.2;
}
.kpi small {
  font-size: 0.85rem;
  color: #4f648c;
}
.kpi.alerta {
  background: #fff3e6;
  border-color: #fbd3ad;
}
.kpi.alerta .et,
.kpi.alerta b,
.kpi.alerta small {
  color: #9a4a08;
}
.ver {
  align-self: flex-start;
  padding: 0;
  border: 0;
  background: none;
  color: #9a4a08;
  font-family: inherit;
  font-size: 0.85rem;
  font-weight: 700;
  text-decoration: underline;
  cursor: pointer;
}

/* Tarjetas */
.tarjeta {
  padding: 18px 20px;
  margin-bottom: 16px;
  background: #fff;
  border: 1px solid #dbe4f3;
  border-radius: 20px;
}
.tarjeta h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 1.1rem;
  color: #0b2f6b;
  font-family: inherit;
}
.sub {
  margin: 2px 0 14px;
  font-size: 0.85rem;
  color: #4f648c;
}
.sub-movil,
.detalle-barra {
  display: none;
}
.vacio {
  margin: 0;
  padding: 18px 0;
  text-align: center;
  color: #6b7fa3;
}
.barras {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  height: 170px;
  padding: 0 4px;
  border-bottom: 1px solid #dbe4f3;
}
.col {
  position: relative;
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  cursor: pointer;
}
.col:hover,
.col:focus-visible,
.col.abierta {
  z-index: 5;
}
.col:focus-visible {
  outline: 3px solid #f9730c;
  outline-offset: 2px;
  border-radius: 8px;
}
.col:hover .b,
.col:focus-visible .b,
.col.abierta .b {
  background: #1d4e9d;
}
.col.hoy:hover .b,
.col.hoy:focus-visible .b,
.col.hoy.abierta .b {
  background: #d95f00;
}

/* Globo con las personas visitadas */
.globo {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  display: none;
  width: 240px;
  padding: 10px 12px;
  border-radius: 14px;
  background: #0b2f6b;
  color: #fff;
  font-size: 0.8rem;
  text-align: left;
  transform: translateX(-50%);
  cursor: default;
  pointer-events: none;
}
.globo::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  margin-left: -6px;
  border: 6px solid transparent;
  border-top-color: #0b2f6b;
}
.col:hover .globo,
.col:focus-visible .globo,
.col.abierta .globo {
  display: block;
}
.col.izq .globo {
  left: 0;
  transform: none;
}
.col.izq .globo::after {
  left: 28px;
}
.col.der .globo {
  right: 0;
  left: auto;
  transform: none;
}
.col.der .globo::after {
  right: 22px;
  left: auto;
  margin-left: 0;
}
.g-titulo {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
  font-size: 0.85rem;
  font-weight: 700;
}
.g-titulo span {
  color: #ffb877;
  white-space: nowrap;
}
.g-fila {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 0;
  border-top: 1px solid rgba(255, 255, 255, 0.18);
}
.g-fila span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.g-fila i {
  font-style: normal;
  opacity: 0.8;
  white-space: nowrap;
}
.g-mas,
.g-vacio {
  margin: 0;
  padding-top: 4px;
  opacity: 0.85;
}
.g-mas {
  border-top: 1px solid rgba(255, 255, 255, 0.18);
}
.col .n {
  font-size: 0.8rem;
  color: #4f648c;
}
.col .b {
  display: block;
  width: 100%;
  max-width: 48px;
  border-radius: 8px 8px 0 0;
  background: #c4d3ee;
  transition: background 0.15s;
}
.col.hoy .b {
  background: #f9730c;
}
.col.hoy .n {
  color: #9a4a08;
  font-weight: 700;
}
.etiquetas {
  display: flex;
  gap: 10px;
  padding: 6px 4px 0;
}
.etiquetas span {
  flex: 1;
  text-align: center;
  font-size: 0.75rem;
  color: #4f648c;
  white-space: nowrap;
}
.pila {
  display: flex;
  gap: 3px;
  height: 24px;
  margin-bottom: 12px;
}
.pila span {
  border-radius: 7px;
}
.leyenda {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 24px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.leyenda li {
  display: flex;
  align-items: center;
  gap: 8px;
}
.leyenda i {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  flex: none;
}
.leyenda b {
  margin-left: auto;
}
.dos {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.dos .tarjeta {
  margin-bottom: 0;
}
.ranking {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ranking li {
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
}
.pos {
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #e6edf9;
  color: #1d4e9d;
  font-size: 0.75rem;
  font-weight: 700;
}
.ranking li:first-child .pos {
  background: #f9730c;
  color: #fff;
}
.nom {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pista {
  display: block;
  height: 6px;
  border-radius: 999px;
  background: #e6edf9;
}
.pista i {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: #1d4e9d;
}
.ranking li:first-child .pista i {
  background: #f9730c;
}

.mensaje {
  padding: 40px 0;
  text-align: center;
  color: #4f648c;
}
.mensaje.error {
  color: #b42318;
}

/* Panel sin visita */
.fondo {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(11, 47, 107, 0.45);
}
.panel {
  box-sizing: border-box;
  width: 100%;
  max-width: 520px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 24px;
  border-radius: 24px;
  background: #1d4e9d;
  color: #fff;
}
.panel-cabeza {
  display: flex;
  align-items: center;
  gap: 12px;
}
.panel-titulos {
  flex: 1;
  min-width: 0;
}
.panel-cabeza h2 {
  margin: 0;
  font-size: 1.2rem;
  line-height: 1.2;
}
.panel-sub {
  margin: 4px 0 0;
  font-size: 0.85rem;
  opacity: 0.8;
}
.tirador,
.menu-asa {
  display: none;
}
.cerrar-x {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  cursor: pointer;
  transition: background 0.15s;
}
.cerrar-x:hover {
  background: rgba(255, 255, 255, 0.32);
}
.lista-sv {
  margin: 0;
  padding: 0;
  list-style: none;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.lista-sv li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: 12px;
  align-items: center;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.15);
}
.lista-sv .nombre {
  font-weight: 700;
}
.lista-sv .estado {
  font-size: 0.85rem;
  opacity: 0.9;
}
.lista-sv .ultima {
  padding: 2px 10px;
  border-radius: 999px;
  background: #fff3e6;
  color: #9a4a08;
  font-size: 0.8rem;
  font-weight: 700;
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

@media (max-width: 860px) {
  .kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .dos {
    grid-template-columns: 1fr;
  }
}

/* Celular */
@media (max-width: 640px) {
  .stats {
    padding: 16px 16px 32px;
    overflow-x: clip;
  }
  .tarjeta,
  .kpi {
    min-width: 0;
  }

  /* Encabezado: título a la izquierda, botón redondo a la derecha */
  .encabezado {
    flex-wrap: nowrap;
    gap: 12px;
  }
  .titulo-bloque {
    flex: 1;
    min-width: 0;
    gap: 12px;
  }
  .icono {
    width: 52px;
    height: 52px;
    flex: none;
  }
  h1 {
    font-size: 1.7rem;
  }
  .titulo-bloque p {
    margin-top: 2px;
    font-size: 0.85rem;
    line-height: 1.3;
  }
  .btn-informe {
    width: 52px;
    height: 52px;
    flex: none;
    justify-content: center;
    padding: 0;
  }
  .btn-informe .txt,
  .btn-informe .chev {
    display: none;
  }
  .btn-informe.ocupado {
    opacity: 0.6;
    pointer-events: none;
  }

  /* Panel "Sin visita": hoja desde abajo */
  .fondo {
    align-items: end;
    justify-items: stretch;
    padding: 0;
  }
  .panel {
    max-width: none;
    max-height: 80vh;
    gap: 12px;
    padding: 12px 16px calc(20px + env(safe-area-inset-bottom, 0px));
    border-radius: 26px 26px 0 0;
    animation: subir 0.25s ease;
    transition: transform 0.2s ease;
  }
  /* Zona táctil amplia para arrastrar; la barrita es el ::after */
  .tirador {
    display: block;
    position: relative;
    align-self: stretch;
    height: 28px;
    margin: -12px -16px -8px;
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
  .lista-sv li {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 2px 12px;
  }
  .lista-sv .ultima {
    grid-column: 2;
    grid-row: 1 / span 2;
  }
  .lista-sv .estado {
    grid-column: 1;
    grid-row: 2;
  }
  /* Opciones de descarga: hoja desde abajo */
  .menu-velo {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 1190;
    background: rgba(11, 47, 107, 0.55);
  }
  .menu {
    position: fixed;
    inset: auto 0 0 0;
    z-index: 1200;
    transition: transform 0.2s ease;
    width: auto;
    max-width: none;
    gap: 8px;
    padding: 30px 16px calc(18px + env(safe-area-inset-bottom));
    border: 0;
    border-radius: 26px 26px 0 0;
    box-shadow: 0 -10px 40px rgba(11, 47, 107, 0.25);
  }
  /* Zona táctil amplia para arrastrar; la barrita es el ::after */
  .menu-asa {
    display: block;
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 30px;
    cursor: grab;
    touch-action: none;
  }
  .menu-asa:active {
    cursor: grabbing;
  }
  .menu-asa::after {
    content: '';
    position: absolute;
    top: 10px;
    left: 50%;
    width: 40px;
    height: 4px;
    border-radius: 999px;
    background: #c9d6ec;
    transform: translateX(-50%);
  }
  .menu-titulo {
    display: block;
    margin: 0 4px 4px;
    font-size: 1.05rem;
    font-weight: 700;
    color: #0b2f6b;
    font-family: inherit;
  }
  .op {
    padding: 14px;
    gap: 14px;
    border-radius: 18px;
  }
  .op .ir {
    display: none;
  }
  .op-pdf {
    background: #fff3e6;
    border-color: #fbd3ad;
  }
  .op-pdf .oi {
    background: #f9730c;
    color: #fff;
  }
  .op .tx b {
    font-size: 1rem;
  }
  .op .tx small {
    font-size: 0.85rem;
  }
  .velo-enter-active,
  .velo-leave-active {
    transition: opacity 0.2s ease;
  }
  .velo-enter-from,
  .velo-leave-to {
    opacity: 0;
  }
  .hoja-enter-active,
  .hoja-leave-active {
    transition: transform 0.25s ease;
  }
  .hoja-enter-from,
  .hoja-leave-to {
    transform: translateY(100%);
  }

  /* Periodos: una fila que se desliza, con el borde derecho difuminado */
  .periodos {
    flex-wrap: nowrap;
    margin: 16px -16px 14px;
    padding: 2px 16px 2px 16px;
    overflow-x: auto;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
    -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 36px), transparent);
    mask-image: linear-gradient(to right, #000 calc(100% - 36px), transparent);
  }
  .periodos::-webkit-scrollbar {
    display: none;
  }
  .periodos::after {
    content: '';
    flex: none;
    width: 28px;
  }
  .periodos button {
    flex: none;
    white-space: nowrap;
    padding: 9px 16px;
  }

  /* Indicadores más compactos */
  .kpis {
    gap: 10px;
    margin-bottom: 12px;
  }
  .kpi {
    padding: 12px 14px;
    border-radius: 16px;
  }
  .kpi .et {
    font-size: 0.8rem;
  }
  .kpi b {
    font-size: 1.7rem;
  }
  .kpi small,
  .ver {
    font-size: 0.8rem;
  }

  /* Gráfica: se desliza dentro de la tarjeta */
  .tarjeta {
    padding: 16px;
    margin-bottom: 12px;
  }
  .sub-pc {
    display: none;
  }
  .sub-movil {
    display: inline;
  }
  .grafica {
    margin: 0 -16px;
    padding: 0 16px;
    overflow-x: auto;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
  }
  .grafica::-webkit-scrollbar {
    display: none;
  }
  .grafica-in {
    min-width: calc(var(--n) * 54px);
  }
  .barras,
  .etiquetas {
    gap: 8px;
  }
  .globo {
    display: none !important;
  }
  .detalle-barra {
    display: block;
    margin-top: 12px;
    padding: 12px 14px;
    border-radius: 14px;
    background: #0b2f6b;
    color: #fff;
    font-size: 0.85rem;
  }

  .leyenda {
    gap: 8px 16px;
  }
}
</style>
