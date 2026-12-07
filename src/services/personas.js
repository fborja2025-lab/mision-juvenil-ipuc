import { supabase } from './supabase'

export async function contarPorEstado() {
  const { data, error } = await supabase.rpc('conteo_por_estado')
  if (error) throw error

  const conteo = { simpatizante: 0, convertido: 0, reconciliado: 0, bautizado: 0 }
  for (const fila of data) conteo[fila.etapa] = Number(fila.total)

  return { ...conteo, total: Object.values(conteo).reduce((a, b) => a + b, 0) }
}

export async function crearPersona({ nombre, telefono, autoriza_datos }) {
  const { data, error } = await supabase
    .from('personas')
    .insert({ nombre, telefono, autoriza_datos })
    .select()
    .single()
  if (error) throw error
  return data
}