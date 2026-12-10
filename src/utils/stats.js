import { aISO, desdeISO, sumarDiasISO, hoyISO } from './fechas'
import { ORDEN } from './estados'

export const DIAS_SIN_VISITA = 30

export const PERIODOS = [
  { clave: 'mes', etiqueta: 'Este mes' },
  { clave: '3m', etiqueta: 'Últimos 3 meses' },
  { clave: 'anio', etiqueta: 'Este año' },
  { clave: 'todo', etiqueta: 'Todo' },
]

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

export function etiquetaCorta(iso) {
  const [, mes, dia] = iso.split('-').map(Number)
  return `${dia} ${MESES[mes - 1]}`
}

export function etiquetaMes(iso) {
  const [anio, mes] = iso.split('-').map(Number)
  return `${MESES[mes - 1]} ${String(anio).slice(2)}`
}

export function etiquetaRango(inicio, fin) {
  const [, m1, d1] = inicio.split('-').map(Number)
  const [, m2, d2] = fin.split('-').map(Number)
  return m1 === m2 ? `${d1} – ${d2} ${MESES[m2 - 1]}` : `${d1} ${MESES[m1 - 1]} – ${d2} ${MESES[m2 - 1]}`
}

function lunesDe(iso) {
  const f = desdeISO(iso)
  const atras = (f.getDay() + 6) % 7
  return aISO(new Date(f.getFullYear(), f.getMonth(), f.getDate() - atras))
}

// Rango [desde, hasta] del periodo. desde = null significa "desde siempre".
export function rangoPeriodo(clave, hoy = hoyISO()) {
  const f = desdeISO(hoy)
  if (clave === 'mes') return { desde: aISO(new Date(f.getFullYear(), f.getMonth(), 1)), hasta: hoy }
  if (clave === '3m') return { desde: aISO(new Date(f.getFullYear(), f.getMonth() - 3, f.getDate())), hasta: hoy }
  if (clave === 'anio') return { desde: aISO(new Date(f.getFullYear(), 0, 1)), hasta: hoy }
  return { desde: null, hasta: hoy }
}

export function etiquetaPeriodo(clave) {
  return PERIODOS.find((p) => p.clave === clave)?.etiqueta ?? ''
}

// Personas con más de 30 días sin visita (o sin visitas y registradas hace más de 30 días)
export function personasSinVisita(personas, hoy = hoyISO()) {
  const limite = sumarDiasISO(hoy, -DIAS_SIN_VISITA)
  return personas
    .filter((p) => {
      const referencia = p.ultimaVisita ?? (p.creado_en ? p.creado_en.slice(0, 10) : null)
      return referencia && referencia < limite
    })
    .sort((a, b) => (a.ultimaVisita ?? '').localeCompare(b.ultimaVisita ?? ''))
}

function contar(lista, clave) {
  const mapa = new Map()
  for (const item of lista) {
    const k = clave(item)
    if (k) mapa.set(k, (mapa.get(k) ?? 0) + 1)
  }
  return [...mapa.entries()].map(([nombre, total]) => ({ nombre, total }))
}

function ranking(lista, clave, max = 5) {
  return contar(lista, clave)
    .sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre, 'es'))
    .slice(0, max)
}

// Barras: por semana si el rango es corto, por mes si es largo.
function serieTemporal(visitas, desde, hasta) {
  if (!visitas.length) return { unidad: 'semana', barras: [] }
  const inicio = desde ?? visitas.reduce((m, v) => (v.fecha < m ? v.fecha : m), visitas[0].fecha)
  const dias = (desdeISO(hasta) - desdeISO(inicio)) / 86400000
  const porSemana = dias <= 100

  const barras = []
  if (porSemana) {
    let cursor = lunesDe(inicio)
    const ultima = lunesDe(hasta)
    while (cursor <= ultima) {
      barras.push({
        inicio: cursor,
        etiqueta: etiquetaCorta(cursor),
        rango: etiquetaRango(cursor, sumarDiasISO(cursor, 6)),
        total: 0,
        visitas: [],
        actual: cursor === ultima,
      })
      cursor = sumarDiasISO(cursor, 7)
    }
    for (const v of visitas) {
      const b = barras.find((x) => x.inicio === lunesDe(v.fecha))
      if (b) {
        b.total++
        b.visitas.push(v)
      }
    }
    return { unidad: 'semana', barras }
  }

  const f0 = desdeISO(inicio)
  const f1 = desdeISO(hasta)
  let y = f0.getFullYear()
  let m = f0.getMonth()
  while (y < f1.getFullYear() || (y === f1.getFullYear() && m <= f1.getMonth())) {
    const clave = `${y}-${String(m + 1).padStart(2, '0')}`
    barras.push({
      inicio: `${clave}-01`,
      etiqueta: etiquetaMes(`${clave}-01`),
      rango: etiquetaMes(`${clave}-01`),
      total: 0,
      visitas: [],
      actual: y === f1.getFullYear() && m === f1.getMonth(),
    })
    m++
    if (m > 11) {
      m = 0
      y++
    }
  }
  for (const v of visitas) {
    const b = barras.find((x) => x.inicio.slice(0, 7) === v.fecha.slice(0, 7))
    if (b) {
      b.total++
      b.visitas.push(v)
    }
  }
  return { unidad: 'mes', barras: barras.slice(-12) }
}

export function calcularStats({ personas, visitas, periodo, hoy = hoyISO() }) {
  const { desde, hasta } = rangoPeriodo(periodo, hoy)
  const enPeriodo = visitas
    .filter((v) => (!desde || v.fecha >= desde) && v.fecha <= hasta)
    .sort((a, b) => b.fecha.localeCompare(a.fecha))

  const visitadas = new Set(enPeriodo.map((v) => v.personaId).filter(Boolean))
  const sinVisita = personasSinVisita(personas, hoy)

  const estados = ORDEN.map((clave) => ({
    clave,
    total: personas.filter((p) => p.estado === clave).length,
  }))

  const serie = serieTemporal(enPeriodo, desde, hasta)
  const maximo = Math.max(1, ...serie.barras.map((b) => b.total))

  return {
    desde,
    hasta,
    kpis: {
      personas: personas.length,
      visitas: enPeriodo.length,
      visitadas: visitadas.size,
      sinVisita: sinVisita.length,
    },
    sinVisita,
    unidad: serie.unidad,
    barras: serie.barras.map((b) => ({
      ...b,
      visitas: [...b.visitas].sort((x, y) => x.fecha.localeCompare(y.fecha)),
      alto: Math.round((b.total / maximo) * 100),
    })),
    estados,
    temas: ranking(enPeriodo, (v) => v.temaTitulo),
    equipo: ranking(enPeriodo, (v) => v.hechaPorNombre ?? 'Sin registrar'),
    detalle: enPeriodo,
  }
}
