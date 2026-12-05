import { ref } from 'vue'
import { supabase } from './supabase'

export const sesion = ref(null)

supabase.auth.getSession().then(({ data }) => {
  sesion.value = data.session
})

supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
  sesion.value = nuevaSesion
})

export async function cerrarSesion() {
  await supabase.auth.signOut()
}