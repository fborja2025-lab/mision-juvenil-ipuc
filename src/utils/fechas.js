// Todas las fechas se manejan como texto AAAA-MM-DD en la hora local, sin zonas horarias.

export function aISO(fecha) {
  const m = String(fecha.getMonth() + 1).padStart(2, '0')
  const d = String(fecha.getDate()).padStart(2, '0')
  return `${fecha.getFullYear()}-${m}-${d}`
}

export function hoyISO() {
  return aISO(new Date())
}

export function formatearFecha(iso) {
  if (!iso) return ''
  const [anio, mes, dia] = iso.split('-')
  return `${dia}/${mes}/${anio}`
}

// Lunes de la semana actual
export function inicioSemanaISO() {
  const hoy = new Date()
  const atras = (hoy.getDay() + 6) % 7
  return aISO(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - atras))
}

export function inicioMesISO() {
  const hoy = new Date()
  return aISO(new Date(hoy.getFullYear(), hoy.getMonth(), 1))
}

// Fecha de hace N días
export function haceDiasISO(dias) {
  const hoy = new Date()
  return aISO(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - dias))
}

export function desdeISO(iso) {
  const [anio, mes, dia] = iso.split('-').map(Number)
  return new Date(anio, mes - 1, dia)
}

export function sumarDiasISO(iso, dias) {
  const fecha = desdeISO(iso)
  fecha.setDate(fecha.getDate() + dias)
  return aISO(fecha)
}
