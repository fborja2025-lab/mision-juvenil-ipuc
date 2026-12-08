<script setup>
import { ref, watch, nextTick } from 'vue'

const props = defineProps({
  abierto: Boolean,
  titulo: { type: String, default: '' },
  mensaje: { type: String, default: '' },
  textoConfirmar: { type: String, default: 'Eliminar' },
  cargando: Boolean,
})
const emit = defineEmits(['confirmar', 'cancelar'])

const botonCancelar = ref(null)

watch(
  () => props.abierto,
  async (abierto) => {
    if (abierto) {
      await nextTick()
      botonCancelar.value?.focus()
    }
  },
)
</script>

<template>
  <Teleport to="body">
    <div
      v-if="abierto"
      class="cd-fondo"
      @click.self="emit('cancelar')"
      @keydown.esc="emit('cancelar')"
    >
      <div class="cd-modal" role="alertdialog" aria-modal="true" aria-labelledby="cd-titulo">
        <h2 id="cd-titulo">{{ titulo }}</h2>
        <p>{{ mensaje }}</p>
        <div class="cd-acciones">
          <button ref="botonCancelar" type="button" class="cd-cancelar" @click="emit('cancelar')">
            Cancelar
          </button>
          <button type="button" class="cd-confirmar" :disabled="cargando" @click="emit('confirmar')">
            {{ cargando ? 'Eliminando…' : textoConfirmar }}
          </button>
        </div>
      </div>
    </div>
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
  width: 100%;
  max-width: 380px;
  padding: 28px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 20px 50px rgba(11, 47, 107, 0.35);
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
</style>
