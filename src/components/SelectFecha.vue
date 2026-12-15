<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { Calendar, ChevronLeft, ChevronRight } from '@lucide/vue'
import { aISO, desdeISO, formatearFecha, hoyISO, sumarDiasISO } from '../utils/fechas'

// Calendario propio. En pantallas táctiles se usa el selector de fecha del teléfono.
const props = defineProps({
  modelValue: { type: String, default: '' },
  max: { type: String, default: '' },
  labelledBy: { type: String, default: '' },
  idBase: { type: String, default: 'fecha' },
})
const emit = defineEmits(['update:modelValue'])

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]
const SEMANA = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

const abierto = ref(false)
const vista = ref({ anio: 2000, mes: 0 })
const enfocado = ref('')
const raiz = ref(null)
const boton = ref(null)
const rejilla = ref(null)

const idDialogo = computed(() => `${props.idBase}-calendario`)
const hoy = computed(() => hoyISO())

const titulo = computed(() => {
  const mes = MESES[vista.value.mes]
  return `${mes[0].toUpperCase()}${mes.slice(1)} ${vista.value.anio}`
})

const dias = computed(() => {
  const { anio, mes } = vista.value
  const primero = new Date(anio, mes, 1)
  const desfase = (primero.getDay() + 6) % 7 // semana desde el lunes
  const inicio = new Date(anio, mes, 1 - desfase)
  // Solo las semanas que el mes necesita (4, 5 o 6), para que el calendario se ajuste a cada mes
  const diasDelMes = new Date(anio, mes + 1, 0).getDate()
  const semanas = Math.ceil((desfase + diasDelMes) / 7)
  return Array.from({ length: semanas * 7 }, (_, i) => {
    const fecha = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i)
    const iso = aISO(fecha)
    return {
      iso,
      numero: fecha.getDate(),
      delMes: fecha.getMonth() === mes,
      futuro: !!props.max && iso > props.max,
      etiqueta: `${fecha.getDate()} de ${MESES[fecha.getMonth()]} de ${fecha.getFullYear()}`,
    }
  })
})

const hayMesSiguiente = computed(() => {
  if (!props.max) return true
  const { anio, mes } = vista.value
  return aISO(new Date(anio, mes + 1, 1)) <= props.max
})

function limitar(iso) {
  return props.max && iso > props.max ? props.max : iso
}

function irAlMes(iso) {
  const f = desdeISO(iso)
  vista.value = { anio: f.getFullYear(), mes: f.getMonth() }
}

async function abrir() {
  const base = limitar(props.modelValue || hoy.value)
  irAlMes(base)
  enfocado.value = base
  abierto.value = true
  await nextTick()
  enfocarDia()
}

function cerrar(devolverFoco = false) {
  abierto.value = false
  if (devolverFoco) boton.value?.focus()
}

function enfocarDia() {
  rejilla.value?.querySelector(`[data-fecha="${enfocado.value}"]`)?.focus()
}

function elegir(iso) {
  if (props.max && iso > props.max) return
  emit('update:modelValue', iso)
  cerrar(true)
}

function cambiarMes(delta) {
  const { anio, mes } = vista.value
  const nuevo = new Date(anio, mes + delta, 1)
  vista.value = { anio: nuevo.getFullYear(), mes: nuevo.getMonth() }
  // El foco se mueve al mismo día del nuevo mes (o al último día válido)
  const dia = Math.min(desdeISO(enfocado.value).getDate(), new Date(nuevo.getFullYear(), nuevo.getMonth() + 1, 0).getDate())
  enfocado.value = limitar(aISO(new Date(nuevo.getFullYear(), nuevo.getMonth(), dia)))
}

async function moverFoco(iso) {
  enfocado.value = limitar(iso)
  irAlMes(enfocado.value)
  await nextTick()
  enfocarDia()
}

function teclasRejilla(evento) {
  const actual = enfocado.value
  const f = desdeISO(actual)
  const dentroSemana = (f.getDay() + 6) % 7
  const mapa = {
    ArrowLeft: () => sumarDiasISO(actual, -1),
    ArrowRight: () => sumarDiasISO(actual, 1),
    ArrowUp: () => sumarDiasISO(actual, -7),
    ArrowDown: () => sumarDiasISO(actual, 7),
    Home: () => sumarDiasISO(actual, -dentroSemana),
    End: () => sumarDiasISO(actual, 6 - dentroSemana),
    PageUp: () => aISO(new Date(f.getFullYear(), f.getMonth() - 1, Math.min(f.getDate(), 28))),
    PageDown: () => aISO(new Date(f.getFullYear(), f.getMonth() + 1, Math.min(f.getDate(), 28))),
  }
  if (mapa[evento.key]) {
    evento.preventDefault()
    moverFoco(mapa[evento.key]())
  }
}

function teclasGenerales(evento) {
  if (evento.key === 'Escape' && abierto.value) {
    // Cierra solo el calendario, sin cerrar el panel que lo contiene.
    evento.preventDefault()
    evento.stopPropagation()
    cerrar(true)
  }
}

function teclasBoton(evento) {
  if (!abierto.value && ['ArrowDown', 'Enter', ' '].includes(evento.key)) {
    evento.preventDefault()
    abrir()
  }
}

function clicFuera(evento) {
  if (raiz.value && !raiz.value.contains(evento.target)) cerrar()
}

function saliFoco(evento) {
  if (abierto.value && raiz.value && !raiz.value.contains(evento.relatedTarget)) cerrar()
}

watch(
  () => props.modelValue,
  (valor) => {
    if (valor && abierto.value) irAlMes(valor)
  },
)

onMounted(() => document.addEventListener('mousedown', clicFuera))
onBeforeUnmount(() => document.removeEventListener('mousedown', clicFuera))
</script>

<template>
  <div ref="raiz" class="selector" @keydown="teclasGenerales" @focusout="saliFoco">
    <div class="personalizado">
      <button
        :id="`${idBase}-boton`"
        ref="boton"
        type="button"
        class="campo"
        aria-haspopup="dialog"
        :aria-expanded="abierto"
        :aria-controls="idDialogo"
        :aria-labelledby="labelledBy ? `${labelledBy} ${idBase}-boton` : undefined"
        @click="abierto ? cerrar() : abrir()"
        @keydown="teclasBoton"
      >
        <span class="valor" :class="{ vacio: !modelValue }">
          {{ modelValue ? formatearFecha(modelValue) : 'Elegir fecha' }}
        </span>
        <Calendar :size="18" class="icono" aria-hidden="true" />
      </button>

      <div
        v-if="abierto"
        :id="idDialogo"
        class="calendario"
        role="dialog"
        aria-label="Elegir fecha"
      >
        <div class="mes">
          <button type="button" class="nav" aria-label="Mes anterior" @click="cambiarMes(-1)">
            <ChevronLeft :size="18" aria-hidden="true" />
          </button>
          <span class="titulo" aria-live="polite">{{ titulo }}</span>
          <button
            type="button"
            class="nav"
            aria-label="Mes siguiente"
            :disabled="!hayMesSiguiente"
            @click="cambiarMes(1)"
          >
            <ChevronRight :size="18" aria-hidden="true" />
          </button>
        </div>

        <div class="semana" aria-hidden="true">
          <span v-for="(letra, i) in SEMANA" :key="i">{{ letra }}</span>
        </div>

        <div ref="rejilla" class="dias" role="grid" :aria-label="titulo" @keydown="teclasRejilla">
          <button
            v-for="dia in dias"
            :key="dia.iso"
            type="button"
            role="gridcell"
            class="dia"
            :class="{
              fuera: !dia.delMes,
              elegido: dia.iso === modelValue,
              hoy: dia.iso === hoy,
            }"
            :data-fecha="dia.iso"
            :tabindex="dia.iso === enfocado ? 0 : -1"
            :disabled="dia.futuro"
            :aria-label="dia.etiqueta"
            :aria-selected="dia.iso === modelValue"
            :aria-current="dia.iso === hoy ? 'date' : undefined"
            @click="elegir(dia.iso)"
          >
            {{ dia.numero }}
          </button>
        </div>

        <div class="pie">
          <span v-if="max" class="nota">No se pueden elegir fechas futuras</span>
          <button type="button" class="hoy-boton" :disabled="!!max && hoy > max" @click="elegir(hoy)">
            Hoy
          </button>
        </div>
      </div>
    </div>

    <input
      :id="idBase"
      class="nativo"
      type="date"
      :max="max || undefined"
      :aria-labelledby="labelledBy || undefined"
      :value="modelValue"
      @input="emit('update:modelValue', $event.target.value)"
    />
  </div>
</template>

<style scoped>
.selector {
  min-width: 0;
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
  font-family: inherit;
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
}
.valor.vacio {
  color: #6b7c99;
}
.icono {
  flex: none;
  color: #1d4e9d;
}

.calendario {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  z-index: 10;
  box-sizing: border-box;
  padding: 14px;
  border-radius: 18px;
  background: #fff;
  color: #0b2f6b;
  box-shadow: 0 14px 30px rgba(5, 20, 60, 0.35);
}
.mes {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.titulo {
  font-size: 1rem;
  font-weight: 700;
}
.nav {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: #e6eefb;
  color: #1d4e9d;
  cursor: pointer;
}
.nav:hover:not(:disabled) {
  background: #d3e0f6;
}
.nav:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.semana,
.dias {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  text-align: center;
}
.semana {
  margin-bottom: 4px;
  color: #4a5f86;
  font-size: 0.78rem;
  font-weight: 700;
}
.semana span {
  padding: 4px 0;
}
.dias {
  gap: 2px;
}
.dia {
  height: 36px;
  display: grid;
  place-items: center;
  box-sizing: border-box;
  border: 2px solid transparent;
  border-radius: 50%;
  background: transparent;
  color: #0b2f6b;
  font-family: inherit;
  font-size: 0.92rem;
  cursor: pointer;
}
.dia:hover:not(:disabled):not(.elegido) {
  background: #e6eefb;
}
.dia.fuera {
  color: #9fb0cc;
}
.dia.hoy {
  border-color: #f9730c;
  color: #c2570a;
  font-weight: 700;
}
.dia.elegido {
  background: #1d4e9d;
  border-color: #1d4e9d;
  color: #fff;
  font-weight: 700;
}
.dia:disabled {
  color: #c3cde0;
  cursor: not-allowed;
}
.dia:focus-visible,
.nav:focus-visible,
.hoy-boton:focus-visible {
  outline: 3px solid #f9730c;
  outline-offset: 1px;
}

.pie {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #e6eefb;
}
.nota {
  color: #4a5f86;
  font-size: 0.78rem;
}
.hoy-boton {
  margin-left: auto;
  padding: 7px 16px;
  border: 0;
  border-radius: 999px;
  background: #e6eefb;
  color: #1d4e9d;
  font-family: inherit;
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;
}
.hoy-boton:hover:not(:disabled) {
  background: #d3e0f6;
}
.hoy-boton:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.nativo {
  display: none;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  margin: 0;
  box-sizing: border-box;
  padding: 12px 16px;
  border: 0;
  border-radius: 999px;
  background: #fff;
  color: #0b2f6b;
  font-family: inherit;
  font-size: 1rem;
  text-align: left;
  /* Safari de iOS ignora el ancho del campo de fecha si conserva su apariencia nativa */
  -webkit-appearance: none;
  appearance: none;
}
.nativo::-webkit-date-and-time-value {
  min-width: 0;
  text-align: left;
}
.nativo::-webkit-datetime-edit {
  padding: 0;
}
.nativo:focus-visible {
  outline: 3px solid #f9730c;
  outline-offset: 2px;
}

@media (pointer: coarse) {
  .personalizado {
    display: none;
  }
  .nativo {
    display: block;
  }
}
</style>
