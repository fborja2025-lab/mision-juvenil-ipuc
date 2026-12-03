import { createRouter, createWebHistory } from 'vue-router'

const Pendiente = (titulo) => ({
  template: `<main style="padding:24px;max-width:1180px;margin:0 auto"><h1>${titulo}</h1></main>`,
})

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/',        component: Pendiente('Inicio') },
    { path: '/simpa',   component: Pendiente('Simpa') },
    { path: '/plan',    component: Pendiente('Plan') },
    { path: '/visitas', component: Pendiente('Visitas') },
    { path: '/ensenar', component: Pendiente('Enseñar') },
    { path: '/stats',   component: Pendiente('Stats') },
  ],
})