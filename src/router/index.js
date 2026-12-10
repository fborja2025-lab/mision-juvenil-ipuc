import { createRouter, createWebHistory } from 'vue-router'
import { h } from 'vue'
import Inicio from '../views/Inicio.vue'
import { supabase } from '../services/supabase'

const Pendiente = (titulo) => ({
  render: () => h('main', { style: 'padding: 24px' }, titulo),
})

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Inicio, meta: { publica: true } },
    { path: '/simpa', component: () => import('../views/SimpaView.vue') },
    { path: '/visitas', component: () => import('../views/VisitasView.vue') },
    {
      path: '/ensenar',
      component: () => import('../views/EnsenarView.vue'),
      meta: { publica: true },
    },
    { path: '/stats', component: () => import('../views/StatsView.vue') },
    { path: '/perfil', component: () => import('../views/PerfilView.vue') },
    {
      path: '/login',
      component: () => import('../views/LoginView.vue'),
      meta: { publica: true, sinNav: true },
    },
  ],
})

router.beforeEach(async (to) => {
  const { data } = await supabase.auth.getSession()
  const haySesion = !!data.session

  if (!to.meta.publica && !haySesion) {
    return { path: '/login', query: { volver: to.fullPath } }
  }
  if (to.path === '/login' && haySesion) {
    return '/'
  }
})

supabase.auth.onAuthStateChange((evento) => {
  if (evento === 'SIGNED_OUT') router.push('/login')
})

export default router