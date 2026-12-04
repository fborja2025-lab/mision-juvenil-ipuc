import { supabase } from './supabase'

export async function contarPorEstado() {
  const { data, error } = await supabase.from('personas').select('estado')
  if (error) throw error
  const conteo = { simpatizante: 0, convertido: 0, reconciliado: 0, bautizado: 0 }
  for (const p of data) conteo[p.estado]++
  return { ...conteo, total: data.length }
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