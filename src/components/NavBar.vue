<script setup>
import {
  Home, CheckSquare, Users, BookOpen, TrendingUp, User, LogOut,
} from '@lucide/vue'
import logo from '../assets/logo.png'

import { useRouter } from 'vue-router'
import { sesion, cerrarSesion } from '../services/sesion'
import { ref } from 'vue'
import ConfirmarDialogo from './ConfirmarDialogo.vue'

const router = useRouter()

const confirmando = ref(false)

async function salir() {
  confirmando.value = false
  await cerrarSesion()
  router.push('/login')
}

const enlaces = [
  { to: '/',        texto: 'Inicio',  icono: Home },
  { to: '/simpa',   texto: 'Simpa',   icono: CheckSquare },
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

  <ConfirmarDialogo
    :abierto="confirmando"
    titulo="¿Listo para irte?"
    mensaje="Aquí te esperamos cuando quieras volver."
    texto-confirmar="Cerrar sesión"
    texto-cancelar="Quedarme"
    tono="aviso"
    :icono="LogOut"
    @confirmar="salir"
    @cancelar="confirmando = false"
  />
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
    grid-template-columns: repeat(5, minmax(0, 1fr));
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
