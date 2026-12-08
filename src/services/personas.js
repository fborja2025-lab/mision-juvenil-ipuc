import { supabase } from './supabase'

export async function listarPersonas() {
  const { data, error } = await supabase
    .from('personas')
    .select('id, nombre, telefono, direccion, estado, creado_en, visitas(fecha)')
    .order('creado_en', { ascending: false })
  if (error) throw error

  return data.map((p) => {
    const fechas = (p.visitas ?? []).map((v) => v.fecha).sort()
    return { ...p, ultimaVisita: fechas.length ? fechas[fechas.length - 1] : null }
  })
}

export async function crearPersona({ nombre, telefono, direccion, estado, autoriza_datos }) {
  const { data, error } = await supabase
    .from('personas')
    .insert({
      nombre,
      telefono,
      direccion: direccion || null,
      estado,
      autoriza_datos,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function actualizarPersona(id, { nombre, telefono, direccion, estado }) {
  const { data, error } = await supabase
    .from('personas')
    .update({
      nombre,
      telefono,
      direccion: direccion || null,
      estado,
    })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function eliminarPersona(id) {
  // Si la base de datos no deja borrar (rol sin permiso), responde sin error pero sin filas.
  const { data, error } = await supabase.from('personas').delete().eq('id', id).select('id')
  if (error) throw error
  if (!data?.length) throw new Error('No tienes permiso para eliminar esta persona')
}

export async function contarPorEstado() {
  const { data, error } = await supabase.rpc('conteo_por_estado')
  if (error) throw error

  const conteo = { simpatizante: 0, convertido: 0, reconciliado: 0, bautizado: 0 }
  for (const fila of data) conteo[fila.etapa] = Number(fila.total)

  return { ...conteo, total: Object.values(conteo).reduce((a, b) => a + b, 0) }
}

export async function actualizarEstadoPersona(id, estado) {
  const { data, error } = await supabase
    .from('personas')
    .update({ estado })
    .eq('id', id)
    .select('id')
  if (error) throw error
  if (!data?.length) throw new Error('No se pudo cambiar el estado')
}
