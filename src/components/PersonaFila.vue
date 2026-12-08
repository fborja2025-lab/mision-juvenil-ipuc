<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { EllipsisVertical, Pencil, Trash2 } from '@lucide/vue'
import { ESTADOS } from '../utils/estados'

const props = defineProps({
  persona: { type: Object, required: true },
  puedeEliminar: { type: Boolean, default: false },
})
const emit = defineEmits(['editar', 'eliminar'])

const menuAbierto = ref(false)
const raiz = ref(null)

const config = computed(() => ESTADOS[props.persona.estado])
const inicial = computed(() => props.persona.nombre.trim()[0]?.toUpperCase() ?? '?')

function formatear(fecha) {
  const [anio, mes, dia] = fecha.split('-')
  return `${dia}/${mes}/${anio}`
}

const detalle = computed(() => {
  const p = props.persona
  const partes = []
  if (p.telefono) partes.push(p.telefono)
  if (p.direccion) partes.push(p.direccion)
  partes.push(p.ultimaVisita ? `Última visita: ${formatear(p.ultimaVisita)}` : 'Sin visitas')
  return partes.join(' · ')
})

function clicFuera(evento) {
  if (raiz.value && !raiz.value.contains(evento.target)) menuAbierto.value = false
}
function tecla(evento) {
  if (evento.key === 'Escape') menuAbierto.value = false
}

function elegir(accion) {
  menuAbierto.value = false
  emit(accion, props.persona)
}

onMounted(() => {
  document.addEventListener('click', clicFuera)
  document.addEventListener('keydown', tecla)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', clicFuera)
  document.removeEventListener('keydown', tecla)
})
</script>

<template>
  <div ref="raiz" class="fila" :style="{ borderLeftColor: config.color }">
    <span class="avatar" :style="{ background: config.color }" aria-hidden="true">{{ inicial }}</span>

    <div class="datos">
      <p class="nombre">{{ persona.nombre }}</p>
      <p class="detalle">{{ detalle }}</p>
    </div>

    <span class="insignia" :style="{ background: config.fondo, color: config.texto }">
      <span class="punto" :style="{ background: config.punto }"></span>
      {{ config.etiqueta }}
    </span>

    <div class="menu-contenedor">
      <button
        type="button"
        class="menu-boton"
        :aria-label="`Opciones de ${persona.nombre}`"
        aria-haspopup="menu"
        :aria-expanded="menuAbierto"
        @click="menuAbierto = !menuAbierto"
      >
        <EllipsisVertical :size="20" aria-hidden="true" />
      </button>

      <div v-if="menuAbierto" class="menu" role="menu">
        <button type="button" role="menuitem" @click="elegir('editar')">
          <Pencil :size="16" aria-hidden="true" /> Editar
        </button>
        <button
          v-if="puedeEliminar"
          type="button"
          role="menuitem"
          class="peligro"
          @click="elegir('eliminar')"
        >
          <Trash2 :size="16" aria-hidden="true" /> Eliminar
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fila {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 16px;
  border: 1px solid #dbe4f3;
  border-left: 4px solid #1d4e9d;
  border-radius: 16px;
  background: #fff;
}
.avatar {
  width: 44px;
  height: 44px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  font-size: 1.15rem;
  font-weight: 700;
}
.datos {
  flex: 1;
  min-width: 0;
}
.nombre {
  margin: 0;
  color: #0b2f6b;
  font-size: 1.05rem;
  font-weight: 700;
}
.detalle {
  margin: 2px 0 0;
  color: #4a5f86;
  font-size: 0.9rem;
}
.insignia {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 600;
  white-space: nowrap;
}
.punto {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.menu-contenedor {
  position: relative;
}
.menu-boton {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: #1d4e9d;
  cursor: pointer;
}
.menu-boton:hover {
  background: #eef3fb;
}
.menu-boton:focus-visible,
.menu button:focus-visible {
  outline: 3px solid #f9730c;
  outline-offset: 2px;
}
.menu {
  position: absolute;
  top: 100%;
  right: 0;
  z-index: 20;
  min-width: 160px;
  padding: 6px;
  border: 1px solid #dbe4f3;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 10px 28px rgba(11, 47, 107, 0.18);
}
.menu button {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #0b2f6b;
  font-size: 0.95rem;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}
.menu button:hover {
  background: #eef3fb;
}
.menu .peligro {
  color: #b42318;
}
.menu .peligro:hover {
  background: #fdecea;
}

@media (max-width: 600px) {
  .insignia {
    display: none;
  }
}
</style>
