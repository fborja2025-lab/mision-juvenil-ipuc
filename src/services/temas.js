import { supabase } from './supabase'

const BUCKET = 'guias'

// conUsos: pide el conteo de visitas por tema. Solo funciona con sesión
// (la tabla visitas no es legible sin iniciar sesión).
export async function listarTemas({ conUsos = false } = {}) {
  const columnas = 'id, numero, titulo, descripcion, archivo_path' + (conUsos ? ', visitas(count)' : '')
  const { data, error } = await supabase.from('temas').select(columnas).order('numero')
  if (error) throw error

  return data.map((t) => ({
    id: t.id,
    numero: t.numero,
    titulo: t.titulo,
    descripcion: t.descripcion,
    archivoPath: t.archivo_path,
    usos: conUsos ? (t.visitas?.[0]?.count ?? 0) : null,
  }))
}

export async function subirGuia(archivo, numero) {
  const ruta = `tema-${numero}-${Date.now()}.pdf`
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(ruta, archivo, { contentType: 'application/pdf' })
  if (error) throw error
  return ruta
}

// Borrado "mejor esfuerzo": si falla, no se interrumpe el flujo.
export async function borrarGuia(ruta) {
  if (!ruta) return
  try {
    await supabase.storage.from(BUCKET).remove([ruta])
  } catch {
    /* sin acción */
  }
}

export async function urlGuia(ruta) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(ruta, 120)
  if (error) throw error
  return data.signedUrl
}

export async function crearTema({ numero, titulo, descripcion, archivoPath = null }) {
  const { error } = await supabase
    .from('temas')
    .insert({ numero, titulo, descripcion, archivo_path: archivoPath })
  if (error) throw error
}

export async function actualizarTema(id, { titulo, descripcion, archivoPath }) {
  const cambios = { titulo, descripcion }
  if (archivoPath !== undefined) cambios.archivo_path = archivoPath
  const { data, error } = await supabase.from('temas').update(cambios).eq('id', id).select('id')
  if (error) throw error
  if (!data?.length) throw new Error('No tienes permiso para editar este tema.')
}

export async function eliminarTema(id) {
  const { data, error } = await supabase.from('temas').delete().eq('id', id).select('id')
  if (error) throw error
  if (!data?.length) throw new Error('No tienes permiso para eliminar este tema.')
}
