import { supabase } from './supabase'

const COLUMNAS = `
  id, fecha, lugar, persona_id, hecha_por, tema_id,
  persona:personas!persona_id(id, nombre, estado),
  hecha:perfiles!hecha_por(nombre),
  tema:temas!tema_id(titulo)
`

export async function listarVisitas() {
  const { data, error } = await supabase
    .from('visitas')
    .select(COLUMNAS)
    .order('fecha', { ascending: false })
  if (error) throw error

  return data.map((v) => ({
    id: v.id,
    fecha: v.fecha,
    lugar: v.lugar,
    personaId: v.persona_id,
    personaNombre: v.persona?.nombre ?? 'Persona eliminada',
    estado: v.persona?.estado ?? 'simpatizante',
    hechaPorId: v.hecha_por,
    hechaPorNombre: v.hecha?.nombre ?? null,
    temaId: v.tema_id,
    temaTitulo: v.tema?.titulo ?? null,
  }))
}

export async function crearVisita({ persona_id, fecha, lugar, hecha_por, tema_id }) {
  const { data, error } = await supabase
    .from('visitas')
    .insert({
      persona_id,
      fecha,
      lugar: lugar || null,
      hecha_por: hecha_por || null,
      tema_id: tema_id || null,
    })
    .select('id')
    .single()
  if (error) throw error
  return data
}

export async function actualizarVisita(id, { fecha, lugar, hecha_por, tema_id }) {
  const { data, error } = await supabase
    .from('visitas')
    .update({
      fecha,
      lugar: lugar || null,
      hecha_por: hecha_por || null,
      tema_id: tema_id || null,
    })
    .eq('id', id)
    .select('id')
  if (error) throw error
  if (!data?.length) throw new Error('No se pudo actualizar la visita')
}

export async function eliminarVisita(id) {
  // Sin permiso, la base de datos responde sin error pero sin filas.
  const { data, error } = await supabase.from('visitas').delete().eq('id', id).select('id')
  if (error) throw error
  if (!data?.length) throw new Error('No tienes permiso para eliminar esta visita')
}

export async function listarEquipo() {
  const { data, error } = await supabase.from('perfiles').select('id, nombre').order('nombre')
  if (error) throw error
  return data.filter((p) => p.nombre)
}

export async function listarTemas() {
  const { data, error } = await supabase.from('temas').select('id, titulo').order('titulo')
  if (error) throw error
  return data
}
