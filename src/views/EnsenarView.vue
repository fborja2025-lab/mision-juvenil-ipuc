<script setup>
import { ref, computed } from 'vue'
import { BookOpen, Search, Plus } from '@lucide/vue'

// Por ahora son datos de prueba; luego vendrán de la tabla "temas" de Supabase.
const temas = ref([
  { id: 1, titulo: 'La Biblia (Parte I)', descripcion: 'Qué es la Biblia, quién la escribió y para qué existe. Es la guía para conocer a Dios y llegar a la salvación.', usos: 0, archivo_url: null },
  { id: 2, titulo: 'La Biblia (Parte II)', descripcion: 'Cómo está organizada, con 66 libros. Cristo es el centro de todo el libro y hay razones para creer que es palabra de Dios.', usos: 0, archivo_url: null },
  { id: 3, titulo: 'Dios es Espíritu', descripcion: 'Quién es Dios y cómo es: invisible, eterno, todopoderoso y único.', usos: 0, archivo_url: null },
  { id: 4, titulo: 'Manifestaciones de Dios', descripcion: 'Dios, siendo invisible, se hizo visible en la historia: como voz, ángel, zarza ardiente y columna de fuego.', usos: 0, archivo_url: null },
  { id: 5, titulo: 'La manifestación más grande', descripcion: 'Cristo es Dios manifestado en carne: Padre en la creación, Hijo en la redención y Espíritu Santo en la regeneración.', usos: 0, archivo_url: null },
  { id: 6, titulo: '¿Por qué debemos ser salvos?', descripcion: 'Dios creó al hombre perfecto, pero la desobediencia trajo el pecado a todos. Por eso todos necesitan ser salvos.', usos: 0, archivo_url: null },
  { id: 7, titulo: 'Cristo es el único Salvador', descripcion: 'Ni el hombre, ni sus obras, ni la Ley podían salvar. Jesús vivió sin pecado, murió por nuestros pecados y resucitó.', usos: 0, archivo_url: null },
  { id: 8, titulo: '¿Qué debo hacer para ser salvo?', descripcion: 'Los pasos que enseña la Biblia: oír la palabra, creer, arrepentirse y ser bautizado por inmersión en el nombre de Jesús.', usos: 0, archivo_url: null },
  { id: 9, titulo: 'La nueva vida en Cristo', descripcion: 'Después de la salvación, perseverar en una vida de obediencia y santidad, con el Espíritu Santo.', usos: 0, archivo_url: null },
])

const busqueda = ref('')
const filtro = ref('todos') // 'todos' | 'usados' | 'sinUsar'
const seleccionado = ref(null)

// Formulario de registro
const mostrandoForm = ref(false)
const form = ref({ titulo: '', descripcion: '', archivo: null })
const error = ref('')

const usados = computed(() => temas.value.filter((t) => t.usos > 0))
const sinUsar = computed(() => temas.value.filter((t) => t.usos === 0))

const visibles = computed(() => {
  let lista = temas.value
  if (filtro.value === 'usados') lista = usados.value
  if (filtro.value === 'sinUsar') lista = sinUsar.value
  const texto = busqueda.value.trim().toLowerCase()
  if (texto) {
    lista = lista.filter(
      (t) => t.titulo.toLowerCase().includes(texto) || t.descripcion.toLowerCase().includes(texto),
    )
  }
  return lista
})

function cerrar() {
  seleccionado.value = null
}

function numero(id) {
  return String(id).padStart(2, '0')
}

function abrirForm() {
  form.value = { titulo: '', descripcion: '', archivo: null }
  error.value = ''
  mostrandoForm.value = true
}

function cerrarForm() {
  mostrandoForm.value = false
}

function elegirArchivo(evento) {
  const archivo = evento.target.files[0]
  error.value = ''
  form.value.archivo = null
  if (!archivo) return
  if (archivo.type !== 'application/pdf') {
    error.value = 'El archivo debe ser un PDF.'
    evento.target.value = ''
    return
  }
  if (archivo.size > 10 * 1024 * 1024) {
    error.value = 'El PDF no puede pesar más de 10 MB.'
    evento.target.value = ''
    return
  }
  form.value.archivo = archivo
}

function guardar() {
  const titulo = form.value.titulo.trim()
  const descripcion = form.value.descripcion.trim()
  if (!titulo || !descripcion) {
    error.value = 'Escribe el título y de qué trata el tema.'
    return
  }
  const id = temas.value.length ? Math.max(...temas.value.map((t) => t.id)) + 1 : 1
  temas.value.push({
    id,
    titulo,
    descripcion,
    usos: 0,
    // Temporal: luego el PDF se subirá a Supabase Storage y aquí irá su enlace.
    archivo_url: form.value.archivo ? URL.createObjectURL(form.value.archivo) : null,
  })
  cerrarForm()
}
</script>

<template>
  <main class="contenedor">
    <header class="encabezado">
      <div class="titulo-bloque">
        <div class="icono"><BookOpen :size="28" /></div>
        <div>
          <h1>Enseñar</h1>
          <p>{{ temas.length }} temas registrados</p>
        </div>
      </div>
      <button class="btn-registrar" type="button" @click="abrirForm">
        <Plus :size="20" /> Registrar
      </button>
    </header>

    <div class="barra">
      <label class="buscador">
        <Search :size="18" />
        <input v-model="busqueda" type="text" placeholder="Buscar por tema o contenido..." />
      </label>
      <div class="filtros">
        <button type="button" :class="{ activo: filtro === 'todos' }" @click="filtro = 'todos'">
          Todos ({{ temas.length }})
        </button>
        <button type="button" :class="{ activo: filtro === 'usados' }" @click="filtro = 'usados'">
          Usados ({{ usados.length }})
        </button>
        <button type="button" :class="{ activo: filtro === 'sinUsar' }" @click="filtro = 'sinUsar'">
          Sin usar ({{ sinUsar.length }})
        </button>
      </div>
    </div>

    <section class="temas">
      <article v-for="tema in visibles" :key="tema.id" class="tema" @click="seleccionado = tema">
        <div class="tema-cabeza">
          <span class="num">{{ numero(tema.id) }}</span>
          <h2>{{ tema.titulo }}</h2>
        </div>
        <p class="desc">{{ tema.descripcion }}</p>
        <p class="uso">
          {{ tema.usos > 0 ? `Usado en ${tema.usos} visitas` : 'Sin usar todavía' }}
          <span v-if="tema.archivo_url"> · Incluye guía PDF</span>
        </p>
      </article>
      <p v-if="visibles.length === 0" class="vacio">No hay temas que coincidan.</p>
    </section>

    <!-- Panel: ver tema -->
    <div v-if="seleccionado" class="fondo" @click.self="cerrar">
      <div class="panel">
        <div class="panel-cabeza">
          <span class="num num-claro">{{ numero(seleccionado.id) }}</span>
          <h2>{{ seleccionado.titulo }}</h2>
          <button type="button" class="cerrar-x" @click="cerrar">✕</button>
        </div>
        <p class="etiqueta">DE QUÉ TRATA</p>
        <p class="panel-desc">{{ seleccionado.descripcion }}</p>
        <p class="panel-uso">
          {{ seleccionado.usos > 0 ? `Usado en ${seleccionado.usos} visitas` : 'Sin usar todavía' }}
        </p>
        <div class="panel-botones">
          <a v-if="seleccionado.archivo_url" class="btn-descargar" :href="seleccionado.archivo_url" target="_blank">
            Descargar guía
          </a>
          <button type="button" class="btn-cerrar" @click="cerrar">Cerrar</button>
        </div>
      </div>
    </div>

    <!-- Panel: registrar tema -->
    <div v-if="mostrandoForm" class="fondo" @click.self="cerrarForm">
      <form class="panel" @submit.prevent="guardar">
        <div class="panel-cabeza">
          <h2>Registrar tema</h2>
          <button type="button" class="cerrar-x" @click="cerrarForm">✕</button>
        </div>

        <label class="campo">
          <span>Título del tema</span>
          <input v-model="form.titulo" type="text" placeholder="Ej: La oración" />
        </label>

        <label class="campo">
          <span>De qué trata</span>
          <textarea v-model="form.descripcion" rows="4" placeholder="Resumen corto del tema"></textarea>
        </label>

        <label class="campo">
          <span>Guía en PDF (opcional)</span>
          <input type="file" accept="application/pdf" @change="elegirArchivo" />
        </label>

        <p v-if="error" class="error">{{ error }}</p>

        <div class="panel-botones">
          <button type="button" class="btn-cerrar" @click="cerrarForm">Cancelar</button>
          <button type="submit" class="btn-descargar">Guardar</button>
        </div>
      </form>
    </div>
  </main>
</template>

<style scoped>
.contenedor {
  max-width: 1180px;
  margin: 0 auto;
  padding: 32px 24px 48px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.encabezado {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.titulo-bloque {
  display: flex;
  align-items: center;
  gap: 16px;
}
.icono {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: #e6edf9;
  color: #1d4e9d;
  display: grid;
  place-items: center;
}
h1 {
  margin: 0;
  font-size: 36px;
  color: #0b2f6b;
}
.titulo-bloque p {
  margin: 0;
  color: #4f648c;
}
.btn-registrar {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #1d4e9d;
  color: #fff;
  border: 0;
  border-radius: 999px;
  padding: 14px 28px;
  font-size: 17px;
  font-weight: 700;
  cursor: pointer;
}
.barra {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  align-items: center;
}
.buscador {
  flex: 1;
  min-width: 240px;
  display: flex;
  align-items: center;
  gap: 10px;
  background: #fff;
  border: 1px solid #c9d6ec;
  border-radius: 999px;
  padding: 0 20px;
  color: #1d4e9d;
}
.buscador input {
  flex: 1;
  border: 0;
  outline: 0;
  padding: 14px 0;
  font-size: 16px;
  background: transparent;
}
.filtros {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.filtros button {
  background: #fff;
  color: #1d4e9d;
  border: 1px solid #c9d6ec;
  border-radius: 999px;
  padding: 10px 20px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
}
.filtros button.activo {
  background: #0b2f6b;
  color: #fff;
  border-color: #0b2f6b;
}
.temas {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
}
.tema {
  background: #fff;
  border: 1px solid #dbe4f3;
  border-radius: 20px;
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  cursor: pointer;
}
.tema:hover {
  border-color: #1d4e9d;
}
.tema-cabeza {
  display: flex;
  align-items: center;
  gap: 12px;
}
.num {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #1d4e9d;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}
h2 {
  margin: 0;
  font-size: 19px;
  color: #0b2f6b;
}
.desc {
  margin: 0;
  color: #4f648c;
  line-height: 1.45;
}
.uso {
  margin: 0;
  font-size: 14px;
  color: #6b7fa3;
}
.vacio {
  grid-column: 1 / -1;
  text-align: center;
  color: #6b7fa3;
}
.fondo {
  position: fixed;
  inset: 0;
  background: rgba(11, 47, 107, 0.45);
  display: grid;
  place-items: center;
  padding: 16px;
  z-index: 50;
}
.panel {
  width: 100%;
  max-width: 520px;
  background: #1d4e9d;
  color: #fff;
  border-radius: 24px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-height: 90vh;
  overflow-y: auto;
}
.panel-cabeza {
  display: flex;
  align-items: center;
  gap: 12px;
}
.panel-cabeza h2 {
  color: #fff;
  flex: 1;
}
.num-claro {
  background: rgba(255, 255, 255, 0.25);
}
.cerrar-x {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  border: 0;
  border-radius: 50%;
  width: 36px;
  height: 36px;
  cursor: pointer;
  font-size: 16px;
}
.etiqueta {
  margin: 0;
  font-size: 13px;
  letter-spacing: 0.06em;
  opacity: 0.8;
}
.panel-desc {
  margin: 0;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 16px;
  padding: 16px;
  line-height: 1.5;
}
.panel-uso {
  margin: 0;
  font-size: 14px;
  opacity: 0.85;
}
.panel-botones {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  flex-wrap: wrap;
}
.btn-descargar {
  background: #f9730c;
  color: #fff;
  text-decoration: none;
  border: 0;
  border-radius: 999px;
  padding: 12px 24px;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
}
.btn-cerrar {
  background: transparent;
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: 999px;
  padding: 12px 24px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
}
.campo {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-weight: 600;
  font-size: 14px;
}
.campo input[type='text'],
.campo textarea {
  border: 0;
  border-radius: 14px;
  padding: 12px 16px;
  font-size: 16px;
  font-family: inherit;
  color: #0b2f6b;
  background: #fff;
  resize: vertical;
}
.campo input[type='file'] {
  font-size: 14px;
  color: #fff;
}
.error {
  margin: 0;
  background: rgba(249, 115, 12, 0.25);
  border-left: 3px solid #f9730c;
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 14px;
}
@media (max-width: 768px) {
  .temas {
    grid-template-columns: 1fr;
  }
  .contenedor {
    padding: 20px 16px 40px;
  }
}
</style>