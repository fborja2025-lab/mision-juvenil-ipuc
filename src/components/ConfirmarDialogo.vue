<script setup>
import { ref, watch, nextTick, computed } from 'vue'
import { Trash2 } from '@lucide/vue'
import { useHojaDeslizable } from '../composables/useHojaDeslizable'

const props = defineProps({
  abierto: Boolean,
  titulo: { type: String, default: '' },
  mensaje: { type: String, default: '' },
  textoConfirmar: { type: String, default: 'Eliminar' },
  textoCancelar: { type: String, default: 'Cancelar' },
  textoCargando: { type: String, default: 'Eliminando…' },
  // 'peligro' (rojo, eliminar) | 'aviso' (naranja, p. ej. cerrar sesión)
  tono: { type: String, default: 'peligro' },
  // componente de icono de lucide (por defecto, papelera)
  icono: { type: [Object, Function], default: null },
  cargando: Boolean,
})
const emit = defineEmits(['confirmar', 'cancelar'])

const botonCancelar = ref(null)
const Icono = computed(() => props.icono || Trash2)

const { estilo, iniciar, mover, terminar, reiniciar } = useHojaDeslizable(
  () => emit('cancelar'),
  { deshabilitado: () => props.cargando },
)

watch(
  () => props.abierto,
  async (abierto) => {
    if (abierto) {
      reiniciar()
      await nextTick()
      botonCancelar.value?.focus()
    }
  },
)
</script>

<template>
  <Teleport to="body">
    <Transition name="cd">
      <div
        v-if="abierto"
        class="cd-fondo"
        @click.self="emit('cancelar')"
        @keydown.esc="emit('cancelar')"
      >
        <div
          class="cd-modal"
          :class="`tono-${tono}`"
          :style="estilo"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="cd-titulo"
        >
          <span
            class="cd-asa"
            aria-hidden="true"
            @pointerdown="iniciar"
            @pointermove="mover"
            @pointerup="terminar"
            @pointercancel="terminar"
          ></span>
          <span class="cd-icono" aria-hidden="true">
            <component :is="Icono" :size="26" :stroke-width="2" />
          </span>
          <h2 id="cd-titulo">{{ titulo }}</h2>
          <p>{{ mensaje }}</p>
          <div class="cd-acciones">
            <button ref="botonCancelar" type="button" class="cd-cancelar" @click="emit('cancelar')">
              {{ textoCancelar }}
            </button>
            <button type="button" class="cd-confirmar" :disabled="cargando" @click="emit('confirmar')">
              {{ cargando ? textoCargando : textoConfirmar }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.cd-fondo {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(11, 47, 107, 0.55);
}
.cd-modal {
  box-sizing: border-box;
  width: 100%;
  max-width: 380px;
  padding: 28px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 20px 50px rgba(11, 47, 107, 0.35);
  text-align: center;
  transition: transform 0.2s ease;
}
.cd-asa {
  display: none;
}
.cd-icono {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  margin: 0 auto 14px;
  border-radius: 50%;
}
.tono-peligro .cd-icono {
  background: #fdecea;
  color: #b42318;
}
.tono-aviso .cd-icono {
  background: #fff3e6;
  color: #f9730c;
}
.cd-modal h2 {
  margin: 0 0 8px;
  color: #0b2f6b;
  font-size: 1.3rem;
}
.cd-modal p {
  margin: 0 0 22px;
  color: #4a5f86;
  line-height: 1.45;
}
.cd-acciones {
  display: flex;
  gap: 12px;
}
.cd-acciones button {
  flex: 1;
  padding: 12px;
  border-radius: 999px;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, transform 0.15s;
}
.cd-cancelar {
  border: 1px solid #c9d5ea;
  background: #fff;
  color: #0b2f6b;
}
.cd-cancelar:hover {
  background: #eef3fb;
  border-color: #1d4e9d;
}
.cd-confirmar {
  border: 0;
  background: #f9730c;
  color: #fff;
}
.cd-confirmar:hover:not(:disabled) {
  background: #d95f00;
}
.tono-peligro .cd-confirmar {
  background: #d92d20;
}
.tono-peligro .cd-confirmar:hover:not(:disabled) {
  background: #b42318;
}
.cd-confirmar:disabled {
  opacity: 0.6;
  cursor: wait;
}
.cd-acciones button:active {
  transform: scale(0.97);
}
.cd-acciones button:focus-visible {
  outline: 3px solid #1d4e9d;
  outline-offset: 2px;
}

/* Transiciones (escritorio: fundido) */
.cd-enter-active,
.cd-leave-active {
  transition: opacity 0.2s ease;
}
.cd-enter-active .cd-modal,
.cd-leave-active .cd-modal {
  transition: transform 0.25s ease;
}
.cd-enter-from,
.cd-leave-to {
  opacity: 0;
}

/* Celular: hoja inferior */
@media (max-width: 640px) {
  .cd-fondo {
    align-items: end;
    padding: 0;
  }
  .cd-modal {
    position: relative;
    max-width: none;
    padding: 28px 20px calc(18px + env(safe-area-inset-bottom));
    border-radius: 26px 26px 0 0;
    box-shadow: 0 -10px 40px rgba(11, 47, 107, 0.25);
  }
  /* Zona táctil amplia para arrastrar; la barrita es el ::after */
  .cd-asa {
    display: block;
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 30px;
    cursor: grab;
    touch-action: none;
  }
  .cd-asa:active {
    cursor: grabbing;
  }
  .cd-asa::after {
    content: '';
    position: absolute;
    top: 10px;
    left: 50%;
    width: 40px;
    height: 4px;
    border-radius: 999px;
    background: #c9d6ec;
    transform: translateX(-50%);
  }
  .cd-icono {
    width: 52px;
    height: 52px;
    margin-bottom: 10px;
  }
  .cd-modal h2 {
    font-size: 1.2rem;
  }
  .cd-modal p {
    margin-bottom: 18px;
    font-size: 0.95rem;
  }
  .cd-acciones {
    flex-direction: column-reverse;
    gap: 8px;
  }
  .cd-acciones button {
    flex: none;
    width: 100%;
    padding: 12px 16px;
    font-size: 0.95rem;
  }
  .cd-enter-from .cd-modal,
  .cd-leave-to .cd-modal {
    transform: translateY(100%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .cd-modal,
  .cd-enter-active,
  .cd-leave-active,
  .cd-enter-active .cd-modal,
  .cd-leave-active .cd-modal {
    transition: none;
  }
}
</style>
