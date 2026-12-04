<script setup>
import {
  Home, CheckSquare, CalendarDays, Users, BookOpen, TrendingUp, User,
} from '@lucide/vue'
import logo from '../assets/logo.png'

import { useRouter } from 'vue-router'
import { LogOut } from '@lucide/vue'
import { sesion, cerrarSesion } from '../services/sesion'
import { ref, watch, nextTick } from 'vue'

const router = useRouter()

const confirmando = ref(false)
const botonCancelar = ref(null)

watch(confirmando, async (abierto) => {
  if (abierto) {
    await nextTick()
    botonCancelar.value?.focus()
  }
})

async function salir() {
  confirmando.value = false
  await cerrarSesion()
  router.push('/login')
}

const enlaces = [
  { to: '/',        texto: 'Inicio',  icono: Home },
  { to: '/simpa',   texto: 'Simpa',   icono: CheckSquare },
  { to: '/plan',    texto: 'Plan',    icono: CalendarDays },
  { to: '/visitas', texto: 'Visitas', icono: Users },
  { to: '/ensenar', texto: 'Enseñar', icono: BookOpen },
  { to: '/stats',   texto: 'Stats',   icono: TrendingUp },
]

</script>

<template>
  <header class="barra">
    <div class="barra-interna">
      <RouterLink to="/" class="logo" aria-label="Misión Juvenil, ir al inicio">
        <img :src="logo" alt="Misión Juvenil" />
      </RouterLink>

      <nav class="menu" aria-label="Principal">
        <RouterLink
          v-for="e in enlaces"
          :key="e.to"
          :to="e.to"
          exact-active-class="activo"
          class="enlace"
        >
          <component :is="e.icono" :size="20" :stroke-width="2" aria-hidden="true" />
          <span>{{ e.texto }}</span>
        </RouterLink>
      </nav>

      <div class="acciones">
        <RouterLink :to="sesion ? '/perfil' : '/login'" class="perfil"
          :aria-label="sesion ? 'Mi perfil' : 'Iniciar sesión'">
          <User :size="22" />
        </RouterLink>

        <button v-if="sesion" type="button" class="perfil" aria-label="Cerrar sesión"
          title="Cerrar sesión" @click="confirmando = true">
          <LogOut :size="22" />
        </button>
      </div>

    </div>
  </header>

    <Teleport to="body">
    <div
      v-if="confirmando"
      class="salir-fondo"
      @click.self="confirmando = false"
      @keydown.esc="confirmando = false"
    >
      <div class="salir-modal" role="dialog" aria-modal="true" aria-labelledby="salir-titulo">
        <h2 id="salir-titulo">¿Listo para irte?</h2>
        <p>Aquí te esperamos cuando quieras volver.</p>
        <div class="salir-acciones">
          <button ref="botonCancelar" type="button" class="salir-cancelar" @click="confirmando = false">
            Quedarme
          </button>
          <button type="button" class="salir-confirmar" @click="salir">Cerrar sesión</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.barra {
  position: sticky;
  top: 0;
  z-index: 10;
  background: #fff;
  border-bottom: 1px solid #e3ebf8;
}
.barra-interna {
  max-width: 1180px;
  margin: 0 auto;
  padding: 12px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.logo img {
  height: 72px;
  width: auto;
  display: block;
}

.menu {
  display: flex;
  gap: 4px;
}
.enlace {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 16px;
  border-radius: 999px;
  font-size: 15px;
  font-weight: 700;
  color: #0b2f6b;
  text-decoration: none;
  transition: background 0.15s;
}
.enlace:hover {
  background: #c9d8f1;
}
.enlace.activo {
  background: #0b2f6b;
  color: #fff;
}

.perfil {
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: #0b2f6b;
  color: #fff;
  cursor: pointer;
}

.acciones {
  display: flex;
  align-items: center;
  gap: 10px;
}

.perfil {
  transition: background .15s, transform .15s;
}
.perfil:hover {
  background: #f9730c;
  transform: translateY(-2px);
}
.perfil:active {
  transform: scale(.95);
}

.enlace:focus-visible,
.perfil:focus-visible,
.logo:focus-visible {
  outline: 3px solid #f9730c;
  outline-offset: 2px;
}

.salir-fondo {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(11, 47, 107, .55);
}
.salir-modal {
  width: 100%;
  max-width: 360px;
  padding: 28px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 20px 50px rgba(11, 47, 107, .35);
}
.salir-modal h2 { margin: 0 0 8px; color: #0b2f6b; font-size: 1.3rem; }
.salir-modal p { margin: 0 0 22px; color: #4a5f86; }
.salir-acciones { display: flex; gap: 12px; }
.salir-acciones button {
  flex: 1;
  padding: 12px;
  border-radius: 999px;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
}
.salir-cancelar { border: 1px solid #c9d5ea; background: #fff; color: #0b2f6b; }
.salir-confirmar { border: 0; background: #f9730c; color: #fff; }
.salir-acciones button:focus-visible { outline: 3px solid #1d4e9d; outline-offset: 2px; }

.salir-acciones button {
  transition: background .15s, border-color .15s, transform .15s;
}
.salir-cancelar:hover {
  background: #eef3fb;
  border-color: #1d4e9d;
}
.salir-confirmar:hover {
  background: #d95f00;
}
.salir-acciones button:active {
  transform: scale(.97);
}

/* Celular: el menú pasa abajo */
@media (max-width: 768px) {
  .barra-interna {
    padding: 8px 16px;
  }
  .logo img {
    height: 48px;
  }

  .menu {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 20;
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 2px;
    padding: 8px 8px calc(8px + env(safe-area-inset-bottom));
    background: #fff;
    border-top: 1px solid #e3ebf8;
  }
  .enlace {
    flex-direction: column;
    gap: 2px;
    min-height: 52px;
    padding: 0;
    border-radius: 14px;
    font-size: 11px;
  }
}

</style>

<!-- Evita que el menú de abajo tape el final de la página en celular -->
<style>
@media (max-width: 768px) {
  body {
    padding-bottom: calc(80px + env(safe-area-inset-bottom));
  }
}
</style>
