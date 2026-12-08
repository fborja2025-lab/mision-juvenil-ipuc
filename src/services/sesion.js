import { ref, computed } from 'vue'
import { supabase } from './supabase'

export const sesion = ref(null)
export const perfil = ref(null)
export const esAdmin = computed(() => perfil.value?.rol === 'admin')

async function cargarPerfil(nuevaSesion) {
  if (!nuevaSesion) {
    perfil.value = null
    return
  }
  const { data } = await supabase
    .from('perfiles')
    .select('nombre, rol')
    .eq('id', nuevaSesion.user.id)
    .maybeSingle()
  perfil.value = data
}

supabase.auth.getSession().then(({ data }) => {
  sesion.value = data.session
  cargarPerfil(data.session)
})

supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
  sesion.value = nuevaSesion
  // No se hacen consultas dentro del callback: se difieren para evitar bloqueos.
  setTimeout(() => cargarPerfil(nuevaSesion), 0)
})

export async function cerrarSesion() {
  await supabase.auth.signOut()
}
