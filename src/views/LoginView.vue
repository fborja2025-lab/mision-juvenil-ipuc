<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../services/supabase'
import logo from '../assets/logo.png'

const router = useRouter()
const email = ref('')
const password = ref('')
const error = ref('')
const aviso = ref('')
const cargando = ref(false)

async function entrar() {
  error.value = ''
  aviso.value = ''
  cargando.value = true
  const { error: err } = await supabase.auth.signInWithPassword({
    email: email.value,
    password: password.value,
  })
  cargando.value = false
  if (err) {
    error.value = 'Correo o contraseña incorrectos'
    return
  }
  router.push('/')
}

async function conGoogle() {
  error.value = ''
  aviso.value = ''
  const { error: err } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin },
  })
  if (err) error.value = 'No se pudo iniciar con Google'
}

async function olvide() {
  error.value = ''
  aviso.value = ''
  if (!email.value) {
    error.value = 'Escribe tu correo para enviarte el enlace'
    return
  }
  const { error: err } = await supabase.auth.resetPasswordForEmail(email.value, {
    redirectTo: window.location.origin,
  })
  if (err) error.value = 'No se pudo enviar el enlace'
  else aviso.value = 'Te enviamos un enlace para cambiar tu contraseña'
}
</script>

<template>
  <main class="login">
    <section class="formulario">

      <div class="contenido">
        <RouterLink to="/" class="logo-enlace" aria-label="Misión Juvenil, ir al inicio de sesión">
          <img :src="logo" alt="Misión Juvenil" class="logo" />
        </RouterLink>

        <h1>Inicia sesión</h1>
        <p class="sub">Entra para ver y registrar a los jóvenes de tu grupo.</p>

        <button type="button" class="google" @click="conGoogle">
          <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
            <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
          </svg>
          Continuar con Google
        </button>

        <div class="separador"><span>o con tu correo</span></div>

        <form @submit.prevent="entrar">
          <label for="correo">Correo</label>
          <div class="campo">
            <Mail :size="20" aria-hidden="true" />
            <input
              id="correo"
              v-model="email"
              type="email"
              placeholder="tucorreo@ejemplo.com"
              autocomplete="email"
              required
            />
          </div>

          <label for="clave">Contraseña</label>
          <div class="campo">
            <Lock :size="20" aria-hidden="true" />
            <input
              id="clave"
              v-model="password"
              type="password"
              placeholder="Tu contraseña"
              autocomplete="current-password"
              required
            />
          </div>

          <button type="button" class="olvide" @click="olvide">¿Olvidaste tu contraseña?</button>

          <p v-if="error" class="mensaje error" role="alert">{{ error }}</p>
          <p v-if="aviso" class="mensaje ok" role="status">{{ aviso }}</p>

          <button type="submit" class="entrar" :disabled="cargando">
            {{ cargando ? 'Entrando…' : 'Entrar' }}
          </button>
        </form>

        <p class="pie">¿Primera vez? <strong>Pide acceso</strong> a tu líder.</p>
      </div>
    </section>

    <aside class="lado">
      <div class="texto">
        <p class="etiqueta">NUESTRO PROPÓSITO</p>
        <blockquote>
          <span class="comilla">“</span>Heme aquí, yo iré<span class="comilla">”</span>
        </blockquote>
        <span class="subrayado" aria-hidden="true"></span>
        <p class="cita"><BookOpen :size="18" aria-hidden="true" /> Isaías 6:8</p>
        <p class="lema">Jóvenes ganando jóvenes — IPUC</p>
      </div>
    </aside>
  </main>
</template>

<style scoped>
.login {
  min-height: 100dvh;
  display: grid;
  grid-template-columns: 1fr 1fr;
  background: #fff;
  overflow: hidden;
}

/* ---------- Lado izquierdo: formulario ---------- */
.formulario {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
}
.contenido {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 440px;
}
.logo { height: 84px; width: auto; margin-bottom: 24px; }
h1 { margin: 0; font-size: 2.4rem; font-weight: 800; color: #0b2f6b; }
.sub { margin: 6px 0 24px; color: #4a5f86; }

.google {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 14px;
  border: 1px solid #c9d5ea;
  border-radius: 999px;
  background: #fff;
  color: #0b2f6b;
  font-size: 1.05rem;
  font-weight: 700;
  cursor: pointer;
}
.google:hover { background: #f4f7fc; }

.separador {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 20px 0;
  color: #6b7c99;
  font-size: .9rem;
}
.separador::before,
.separador::after { content: ''; flex: 1; height: 1px; background: #c9d5ea; }

form { display: flex; flex-direction: column; }
label { margin-bottom: 6px; font-weight: 700; color: #1d4e9d; }
.campo {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  padding: 0 14px;
  border: 1px solid #c9d5ea;
  border-radius: 14px;
  color: #6b7c99;
}
.campo:focus-within { border-color: #1d4e9d; box-shadow: 0 0 0 3px rgba(29, 78, 157, .15); }
.campo input {
  flex: 1;
  min-width: 0;
  padding: 14px 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: #0b2f6b;
  font-size: 1rem;
}

.olvide {
  align-self: flex-end;
  margin: -4px 0 16px;
  padding: 0;
  border: 0;
  background: none;
  color: #1d4e9d;
  font-weight: 700;
  cursor: pointer;
}

.mensaje { margin: 0 0 12px; font-weight: 600; }
.error { color: #b42318; }
.ok { color: #1a7f4b; }

.entrar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 15px;
  border: 0;
  border-radius: 999px;
  background: #1d4e9d;
  color: #fff;
  font-size: 1.1rem;
  font-weight: 700;
  cursor: pointer;
}
.entrar:hover { background: #0b2f6b; }
.entrar:disabled { opacity: .6; cursor: wait; }

.pie { margin: 20px 0 0; text-align: center; color: #4a5f86; }
.pie strong { color: #1d4e9d; }

button:focus-visible,
.campo input:focus-visible { outline: 3px solid #f9730c; outline-offset: 2px; }
.campo input:focus-visible { outline: 0; }


/* ---------- Lado derecho: propósito ---------- */
.lado {
  position: relative;
  display: flex;
  align-items: center;
  padding: 40px 48px 40px 12%;
  margin-left: -6%;
  clip-path: polygon(10% 0, 100% 0, 100% 100%, 0 100%);
  color: #fff;
  background-color: #123f88;
  /* Si agregas public/login-fondo.jpg se ve la foto; si no, queda el degradado */
  background-image:
    linear-gradient(rgba(12, 61, 146, 0.8), rgba(5, 41, 99, 0.9)),
    url('/login-fondo.jpg'),
    linear-gradient(160deg, #0b2f6b, #1d4e9d);
  background-size: cover;
  background-position: center;
}

.texto { position: relative; max-width: 460px; margin-left: auto; margin-right: auto; }
.etiqueta {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 0 0 12px;
  color: #f9730c;
  font-weight: 800;
  letter-spacing: .12em;
}
.etiqueta::after { content: ''; flex: 1; height: 1px; background: rgba(255, 255, 255, .5); }
blockquote {
  margin: 0;
  font-size: clamp(2.4rem, 4.4vw, 4rem);
  font-weight: 800;
  font-style: italic;
  line-height: 1.05;
}
.comilla { color: #f9730c; }
.subrayado {
  display: block;
  width: 70%;
  height: 6px;
  margin: 10px 0 22px;
  border-radius: 6px;
  background: #f9730c;
  transform: rotate(-1.5deg);
}
.cita {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 20px;
  padding: 8px 18px;
  border: 1px solid rgba(255, 255, 255, .7);
  border-radius: 999px;
  font-weight: 600;
}
.lema {
  margin: 0;
  padding-top: 18px;
  border-top: 1px solid rgba(255, 255, 255, .4);
  font-size: 1.05rem;
}

/* ---------- Celular ---------- */
@media (max-width: 768px) {
  .login { grid-template-columns: 1fr; }
  .lado { display: none; }
  .formulario { padding: 32px 20px; }
  .logo { height: 70px; }
  h1 { font-size: 2rem; }
}
</style>
