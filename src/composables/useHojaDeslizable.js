import { ref, computed } from 'vue'

/**
 * Permite cerrar una hoja inferior (bottom sheet) arrastrando la barrita hacia abajo.
 *
 * Uso:
 *   const { estilo, iniciar, mover, terminar, reiniciar } =
 *     useHojaDeslizable(() => emit('cancelar'), { deshabilitado: () => props.cargando })
 *
 *   <div class="mi-hoja" :style="estilo">
 *     <span class="mi-asa" @pointerdown="iniciar" @pointermove="mover"
 *           @pointerup="terminar" @pointercancel="terminar"></span>
 *   </div>
 *
 * Llama a reiniciar() cada vez que la hoja se abra.
 *
 * Opciones:
 *   umbral        px que hay que bajar para cerrar (110)
 *   velocidad     px/ms: un deslizón rápido también cierra (0.6)
 *   retraso       ms que se espera antes de cerrar de verdad. Úsalo en ventanas
 *                 que NO tienen <Transition> de salida (v-if directo), para que
 *                 alcance a verse cómo la hoja termina de bajar (ej. 200).
 *   deshabilitado función que devuelve true si no se debe permitir arrastrar
 */
export function useHojaDeslizable(alCerrar, opciones = {}) {
  const {
    umbral = 110,
    velocidad = 0.6,
    retraso = 0,
    deshabilitado = () => false,
  } = opciones

  const desplazamiento = ref(0)
  const arrastrando = ref(false)
  const cerrando = ref(false)

  let inicioY = 0
  let inicioT = 0
  let idPuntero = null

  function iniciar(e) {
    if (deshabilitado()) return
    if (cerrando.value) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    idPuntero = e.pointerId
    inicioY = e.clientY
    inicioT = performance.now()
    arrastrando.value = true
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function mover(e) {
    if (!arrastrando.value || e.pointerId !== idPuntero) return
    // Solo hacia abajo
    desplazamiento.value = Math.max(0, e.clientY - inicioY)
  }

  function terminar(e) {
    if (!arrastrando.value || e.pointerId !== idPuntero) return
    arrastrando.value = false

    const duracion = Math.max(performance.now() - inicioT, 1)
    const rapidez = desplazamiento.value / duracion
    const cerrar =
      desplazamiento.value > umbral ||
      (rapidez > velocidad && desplazamiento.value > 30)

    if (cerrar) {
      cerrando.value = true
      if (retraso > 0) setTimeout(alCerrar, retraso)
      else alCerrar()
    } else {
      desplazamiento.value = 0 // vuelve a su lugar
    }
  }

  function reiniciar() {
    desplazamiento.value = 0
    arrastrando.value = false
    cerrando.value = false
  }

  const estilo = computed(() => {
    if (cerrando.value) return { transform: 'translateY(100%)' }
    if (arrastrando.value) {
      return { transform: `translateY(${desplazamiento.value}px)`, transition: 'none' }
    }
    return {}
  })

  return { estilo, iniciar, mover, terminar, reiniciar }
}
