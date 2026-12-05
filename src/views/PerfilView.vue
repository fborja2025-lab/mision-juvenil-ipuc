<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Mail } from '@lucide/vue'
import { supabase } from '../services/supabase'

const router = useRouter()
const correo = ref('')
const nombre = ref('')
const nombreGuardado = ref('')
const sinPerfil = ref(false)
const cargando = ref(true)
const guardando = ref(false)
const mensaje = ref('')
const error = ref('')
let userId = null

const inicial = computed(() => (nombreGuardado.value || correo.value || '?')[0].toUpperCase())
const hayCambios = computed(() => nombre.value.trim() && nombre.value.trim() !== nombreGuardado.value)

onMounted(async () => {
  const { data } = await supabase.auth.getSession()
  const usuario = data.session?.user
  if (!usuario) {
    router.replace('/login')
    return
  }
  userId = usuario.id
  correo.value = usuario.email

  const { data: perfil, error: err } = await supabase
    .from('perfiles')
    .select('nombre')
    .eq('id', userId)
    .maybeSingle()

  if (err) error.value = 'No se pudo cargar tu perfil'
  else if (!perfil) sinPerfil.value = true
  else {
    nombre.value = perfil.nombre
    nombreGuardado.value = perfil.nombre
  }
  cargando.value = false
})

async function guardar() {
  mensaje.value = ''
  error.value = ''
  guardando.value = true
  const { data, error: err } = await supabase
    .from('perfiles')
    .update({ nombre: nombre.value.trim() })
    .eq('id', userId)
    .select()
  guardando.value = false
  if (err || !data?.length) {
    error.value = 'No se pudo guardar el cambio'
    return
  }
  nombreGuardado.value = nombre.value.trim()
  mensaje.value = 'Cambios guardados'
}
</script>

<template>
  <main class="perfil-pagina">
    <p v-if="cargando">Cargando…</p>

    <section v-else class="tarjeta">
      <div class="cabecera">
        <div class="avatar" aria-hidden="true">{{ inicial }}</div>
        <div>
          <h1>{{ nombreGuardado || 'Mi perfil' }}</h1>
          <p class="correo"><Mail :size="16" aria-hidden="true" /> {{ correo }}</p>
        </div>
      </div>

      <p v-if="sinPerfil" class="mensaje error">
        Tu usuario aún no tiene perfil. Pídele al administrador que lo cree.
      </p>

      <form v-else @submit.prevent="guardar">
        <label for="nombre">Nombre</label>
        <input id="nombre" v-model="nombre" type="text" required />

        <p v-if="error" class="mensaje error" role="alert">{{ error }}</p>
        <p v-if="mensaje" class="mensaje ok" role="status">{{ mensaje }}</p>

        <button type="submit" :disabled="!hayCambios || guardando">
          {{ guardando ? 'Guardando…' : 'Guardar cambios' }}
        </button>
      </form>
    </section>
  </main>
</template>

<style scoped>
.perfil-pagina { max-width: 560px; margin: 32px auto; padding: 0 24px; color: #0b2f6b; }
.tarjeta { padding: 28px; border: 1px solid #dbe4f3; border-radius: 16px; }
.cabecera { display: flex; align-items: center; gap: 18px; margin-bottom: 24px; }
.avatar {
  width: 64px; height: 64px; flex: none;
  display: grid; place-items: center;
  border-radius: 50%; background: #1d4e9d; color: #fff;
  font-size: 1.8rem; font-weight: 800;
}
h1 { margin: 0; font-size: 1.5rem; }
.correo { display: flex; align-items: center; gap: 6px; margin: 4px 0 0; color: #4a5f86; }
form { display: flex; flex-direction: column; gap: 6px; }
label { font-weight: 700; color: #1d4e9d; }
input { padding: 12px; border: 1px solid #c9d5ea; border-radius: 12px; font-size: 1rem; color: #0b2f6b; }
input:focus-visible, button:focus-visible { outline: 3px solid #f9730c; outline-offset: 2px; }
button {
  margin-top: 14px; padding: 12px; border: 0; border-radius: 999px;
  background: #1d4e9d; color: #fff; font-size: 1rem; font-weight: 700; cursor: pointer;
}
button:hover:not(:disabled) { background: #0b2f6b; }
button:disabled { opacity: .5; cursor: not-allowed; }
.mensaje { margin: 8px 0 0; font-weight: 600; }
.error { color: #b42318; }
.ok { color: #1a7f4b; }
</style>