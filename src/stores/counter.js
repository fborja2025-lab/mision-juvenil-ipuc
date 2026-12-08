import { ref } from 'vue'
import { defineStore } from 'pinia'
import { contarPorEstado } from '../services/personas'

export const useEstadisticasStore = defineStore('estadisticas', () => {
  const simpatizantes = ref(0)
  const total = ref(0)
  const convertidos = ref(0)
  const reconciliados = ref(0)
  const bautizados = ref(0)
  const cargando = ref(false)

  async function cargarEstadisticas() {
    cargando.value = true
    const datos = await contarPorEstado()
    simpatizantes.value = datos.simpatizante ?? 0
    convertidos.value = datos.convertido ?? 0
    reconciliados.value = datos.reconciliado ?? 0
    bautizados.value = datos.bautizado ?? 0
    total.value = datos.total ?? 0
    cargando.value = false
  }

  return { simpatizantes, total, convertidos, reconciliados, bautizados, cargando, cargarEstadisticas }
})