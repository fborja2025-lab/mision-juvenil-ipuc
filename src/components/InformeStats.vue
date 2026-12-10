<script setup>
import { ESTADOS } from '../utils/estados'
import { formatearFecha } from '../utils/fechas'
// Mismo logo que usa la barra de navegación. Si tu archivo se llama distinto, cambia solo esta línea.
import logo from '../assets/logo.png'

defineProps({
  stats: { type: Object, required: true },
  periodoEtiqueta: { type: String, default: '' },
  generado: { type: String, default: '' },
})

function maximo(lista) {
  return Math.max(1, ...lista.map((i) => i.total))
}
</script>

<template>
  <Teleport to="body">
    <div class="informe" aria-hidden="true">
      <header class="cabecera">
        <img class="logo" :src="logo" alt="Misión Juvenil" />
        <span class="fecha">Generado el {{ formatearFecha(generado) }}</span>
      </header>

      <h1>Informe de la misión</h1>
      <p class="periodo">
        Periodo: {{ periodoEtiqueta.toLowerCase() }}
        ({{ stats.desde ? formatearFecha(stats.desde) : 'inicio' }} – {{ formatearFecha(stats.hasta) }})
      </p>

      <h2>Resumen</h2>
      <div class="kpis">
        <div><b>{{ stats.kpis.personas }}</b>Personas en Simpa</div>
        <div><b>{{ stats.kpis.visitas }}</b>Visitas</div>
        <div><b>{{ stats.kpis.visitadas }}</b>Personas visitadas</div>
        <div class="alerta"><b>{{ stats.kpis.sinVisita }}</b>Sin visita hace más de 30 días</div>
      </div>

      <section class="bloque">
        <h2>Visitas por {{ stats.unidad }}</h2>
        <p v-if="!stats.barras.length" class="vacio">No hay visitas en este periodo.</p>
        <div v-else class="barras">
          <div v-for="b in stats.barras" :key="b.inicio" class="col" :class="{ actual: b.actual }">
            <span class="n">{{ b.total }}</span>
            <span class="b" :style="{ height: Math.max(b.alto, 2) + '%' }"></span>
            <span class="l">{{ b.etiqueta }}</span>
          </div>
        </div>
      </section>

      <section class="bloque">
        <h2>Estado de las personas</h2>
        <div class="pila">
          <span
            v-for="e in stats.estados.filter((x) => x.total)"
            :key="e.clave"
            :style="{ flex: e.total, background: ESTADOS[e.clave].color }"
          ></span>
        </div>
        <ul class="leyenda">
          <li v-for="e in stats.estados" :key="e.clave">
            <i :style="{ background: ESTADOS[e.clave].color }"></i>
            {{ ESTADOS[e.clave].plural }}<b>{{ e.total }}</b>
          </li>
        </ul>
      </section>

      <div class="dos bloque">
        <section>
          <h2>Temas más usados</h2>
          <p v-if="!stats.temas.length" class="vacio">Sin datos.</p>
          <div v-for="t in stats.temas" :key="t.nombre" class="rk">
            <span>{{ t.nombre }}<i :style="{ width: (t.total / maximo(stats.temas)) * 100 + '%' }"></i></span>
            <b>{{ t.total }}</b>
          </div>
        </section>
        <section>
          <h2>Visitas por persona del equipo</h2>
          <p v-if="!stats.equipo.length" class="vacio">Sin datos.</p>
          <div v-for="t in stats.equipo" :key="t.nombre" class="rk">
            <span>{{ t.nombre }}<i :style="{ width: (t.total / maximo(stats.equipo)) * 100 + '%' }"></i></span>
            <b>{{ t.total }}</b>
          </div>
        </section>
      </div>

      <section class="salto">
        <h2>Personas sin visita hace más de 30 días ({{ stats.sinVisita.length }})</h2>
        <p v-if="!stats.sinVisita.length" class="vacio">Todas las personas tienen visitas al día.</p>
        <table v-else>
          <thead>
            <tr><th>Persona</th><th>Estado</th><th>Última visita</th></tr>
          </thead>
          <tbody>
            <tr v-for="p in stats.sinVisita" :key="p.id">
              <td>{{ p.nombre }}</td>
              <td>{{ ESTADOS[p.estado]?.etiqueta ?? p.estado }}</td>
              <td>{{ p.ultimaVisita ? formatearFecha(p.ultimaVisita) : 'Nunca' }}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section>
        <h2>Detalle de visitas ({{ stats.detalle.length }})</h2>
        <p v-if="!stats.detalle.length" class="vacio">No hay visitas en este periodo.</p>
        <table v-else>
          <thead>
            <tr><th>Fecha</th><th>Persona</th><th>Hecha por</th><th>Tema</th></tr>
          </thead>
          <tbody>
            <tr v-for="v in stats.detalle" :key="v.id">
              <td>{{ formatearFecha(v.fecha) }}</td>
              <td>{{ v.personaNombre }}</td>
              <td>{{ v.hechaPorNombre ?? '—' }}</td>
              <td>{{ v.temaTitulo ?? 'Sin tema' }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  </Teleport>
</template>

<style>
.informe {
  display: none;
}
@page {
  size: A4;
  margin: 14mm 14mm 16mm;
  @bottom-right {
    content: 'Página ' counter(page) ' de ' counter(pages);
    font-size: 9pt;
    color: #4f648c;
  }
  @bottom-left {
    content: 'Misión Juvenil · IPUC';
    font-size: 9pt;
    color: #4f648c;
  }
}
@media print {
  body > *:not(.informe) {
    display: none !important;
  }
  body {
    background: #fff !important;
  }
  .informe {
    display: block;
    font-family: 'Source Sans 3', system-ui, sans-serif;
    color: #0b2f6b;
    font-size: 10.5pt;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .informe .cabecera {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    border-bottom: 2px solid #f9730c;
    padding-bottom: 6px;
    margin-bottom: 14px;
  }
  .informe .logo {
    display: block;
    height: 46px;
    width: auto;
  }
  .informe .fecha,
  .informe .periodo,
  .informe .vacio {
    color: #4f648c;
  }
  .informe h1 {
    margin: 0;
    font-size: 22pt;
  }
  .informe .periodo {
    margin: 2px 0 14px;
  }
  .informe h2 {
    margin: 0 0 6px;
    font-size: 12pt;
    color: #1d4e9d;
    break-after: avoid;
  }
  .informe .bloque {
    margin-bottom: 16px;
    break-inside: avoid;
  }
  .informe .kpis {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin-bottom: 16px;
  }
  .informe .kpis div {
    background: #eef3fc;
    border-radius: 8px;
    padding: 8px 10px;
    font-size: 9pt;
    color: #4f648c;
  }
  .informe .kpis b {
    display: block;
    font-size: 18pt;
    color: #0b2f6b;
  }
  .informe .kpis .alerta {
    background: #fff3e6;
    color: #9a4a08;
  }
  .informe .kpis .alerta b {
    color: #9a4a08;
  }
  .informe .barras {
    display: flex;
    align-items: flex-end;
    gap: 6px;
    height: 120px;
    border-bottom: 1px solid #dbe4f3;
    padding-bottom: 0;
  }
  .informe .col {
    flex: 1;
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    gap: 2px;
    position: relative;
  }
  .informe .col .b {
    display: block;
    width: 100%;
    max-width: 30px;
    background: #c4d3ee;
    border-radius: 4px 4px 0 0;
  }
  .informe .col.actual .b {
    background: #f9730c;
  }
  .informe .col .n {
    font-size: 8pt;
    color: #4f648c;
  }
  .informe .col .l {
    position: absolute;
    bottom: -14px;
    font-size: 7pt;
    color: #4f648c;
    white-space: nowrap;
  }
  .informe .barras + * {
    margin-top: 18px;
  }
  .informe .pila {
    display: flex;
    gap: 2px;
    height: 14px;
    margin-bottom: 8px;
  }
  .informe .pila span {
    border-radius: 4px;
  }
  .informe .leyenda {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 4px 16px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .informe .leyenda li {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .informe .leyenda i {
    width: 9px;
    height: 9px;
    border-radius: 50%;
  }
  .informe .leyenda b {
    margin-left: auto;
  }
  .informe .dos {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
  }
  .informe .rk {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 6px;
  }
  .informe .rk span {
    flex: 1;
  }
  .informe .rk i {
    display: block;
    height: 4px;
    margin-top: 2px;
    border-radius: 999px;
    background: #1d4e9d;
  }
  .informe .rk:first-of-type i {
    background: #f9730c;
  }
  .informe .salto {
    break-before: page;
  }
  .informe table {
    width: 100%;
    border-collapse: collapse;
    font-size: 9.5pt;
    margin-bottom: 16px;
  }
  .informe thead {
    display: table-header-group;
  }
  .informe th {
    background: #e6edf9;
    color: #0b2f6b;
    text-align: left;
    padding: 5px 8px;
  }
  .informe td {
    padding: 4px 8px;
    border-top: 1px solid #e6edf9;
    color: #36507f;
  }
  .informe tr {
    break-inside: avoid;
  }
}
</style>
