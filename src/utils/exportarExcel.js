import { ESTADOS } from './estados'
import { formatearFecha, hoyISO } from './fechas'

function etiquetaEstado(clave) {
  return ESTADOS[clave]?.etiqueta ?? clave
}

function hoja(libro, nombre, columnas, filas) {
  const h = libro.addWorksheet(nombre)
  h.columns = columnas.map(([header, key, width]) => ({ header, key, width }))
  h.addRows(filas)
  const cabecera = h.getRow(1)
  cabecera.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  cabecera.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4E9D' } }
  cabecera.alignment = { vertical: 'middle' }
  h.views = [{ state: 'frozen', ySplit: 1 }]
  if (filas.length) h.autoFilter = { from: 'A1', to: { row: 1, column: columnas.length } }
  return h
}

// ExcelJS es pesado: se carga solo cuando alguien pide el archivo.
export async function generarExcel({ stats, personas, temas, periodoEtiqueta }) {
  const { default: ExcelJS } = await import('exceljs')
  const libro = new ExcelJS.Workbook()
  libro.creator = 'Misión Juvenil'
  libro.created = new Date()

  const resumen = [
    ['Periodo', periodoEtiqueta],
    ['Desde', stats.desde ? formatearFecha(stats.desde) : 'Inicio'],
    ['Hasta', formatearFecha(stats.hasta)],
    ['Personas en Simpa', stats.kpis.personas],
    ['Visitas en el periodo', stats.kpis.visitas],
    ['Personas visitadas', stats.kpis.visitadas],
    ['Personas sin visita hace más de 30 días', stats.kpis.sinVisita],
    ...stats.estados.map((e) => [`Estado: ${etiquetaEstado(e.clave)}`, e.total]),
  ]
  hoja(libro, 'Resumen', [['Indicador', 'indicador', 42], ['Valor', 'valor', 22]], resumen.map(([indicador, valor]) => ({ indicador, valor })))

  hoja(
    libro,
    'Visitas',
    [
      ['Fecha', 'fecha', 14],
      ['Persona', 'persona', 30],
      ['Estado', 'estado', 16],
      ['Lugar', 'lugar', 28],
      ['Hecha por', 'hechaPor', 22],
      ['Tema', 'tema', 34],
    ],
    stats.detalle.map((v) => ({
      fecha: formatearFecha(v.fecha),
      persona: v.personaNombre,
      estado: etiquetaEstado(v.estado),
      lugar: v.lugar ?? '',
      hechaPor: v.hechaPorNombre ?? '',
      tema: v.temaTitulo ?? '',
    })),
  )

  hoja(
    libro,
    'Personas',
    [
      ['Nombre', 'nombre', 30],
      ['Teléfono', 'telefono', 16],
      ['Dirección', 'direccion', 34],
      ['Estado', 'estado', 16],
      ['Última visita', 'ultima', 16],
      ['Registrada', 'creada', 14],
    ],
    personas.map((p) => ({
      nombre: p.nombre,
      telefono: p.telefono ?? '',
      direccion: p.direccion ?? '',
      estado: etiquetaEstado(p.estado),
      ultima: p.ultimaVisita ? formatearFecha(p.ultimaVisita) : 'Nunca',
      creada: p.creado_en ? formatearFecha(p.creado_en.slice(0, 10)) : '',
    })),
  )

  const usos = new Map()
  for (const v of stats.detalle) if (v.temaId) usos.set(v.temaId, (usos.get(v.temaId) ?? 0) + 1)
  hoja(
    libro,
    'Temas',
    [
      ['N.º', 'numero', 8],
      ['Tema', 'titulo', 40],
      ['Visitas en el periodo', 'usos', 22],
    ],
    temas.map((t) => ({ numero: t.numero, titulo: t.titulo, usos: usos.get(t.id) ?? 0 })),
  )

  return libro.xlsx.writeBuffer()
}

export async function descargarExcel(datos) {
  const buffer = await generarExcel(datos)
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `informe-mision-juvenil-${hoyISO()}.xlsx`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
