<script setup>
import { Users, BookUser, RefreshCw, Heart } from '@lucide/vue'
import StatCard from '../components/StatCard.vue'
import BautizadosBanner from '../components/BautizadosBanner.vue'
import { ref, onMounted } from 'vue'
import { contarPorEstado } from '../services/personas'

const datos = ref({
  simpatizantes: 0,
  total: 0,
  convertidos: 0,
  reconciliados: 0,
  bautizados: 0,
})

onMounted(async () => {
  try {
    const c = await contarPorEstado()
    datos.value = {
      simpatizantes: c.simpatizante,
      total: c.total,
      convertidos: c.convertido,
      reconciliados: c.reconciliado,
      bautizados: c.bautizado,
    }
  } catch {
    // si falla, se quedan en 0
  }
})

</script>

<template>
  <main class="contenedor">
    <section class="bienvenida">
      <div class="saludo">
        <h1>
          <span class="bienvenido">Bienvenido a</span>
          <span class="nombre">Misión <em>Juvenil</em></span>
        </h1>
        <p class="lema">Servir · Conectar · Compartir</p>
        <span class="linea" aria-hidden="true"></span>
      </div>

      <blockquote class="versiculo">
        <p>“Heme aquí, yo iré”</p>
        <cite>Isaías 6:8</cite>
      </blockquote>
    </section>

    <section class="tarjetas">
      <StatCard titulo="Simpatizantes" :valor="datos.simpatizantes" :icono="Users" color="#1d4e9d" to="/simpa" />
      <StatCard titulo="Total registrados" :valor="datos.total" :icono="BookUser" color="#f9730c" to="/simpa" />
      <StatCard titulo="Convertidos" :valor="datos.convertidos" :icono="RefreshCw" color="#f9730c" to="/simpa" />
      <StatCard titulo="Reconciliados" :valor="datos.reconciliados" :icono="Heart" color="#0b2f6b" to="/simpa" />
    </section>

    <BautizadosBanner :valor="datos.bautizados" to="/simpa" />
  </main>
</template>

<style scoped>
.contenedor {
  max-width: 1180px;
  margin: 0 auto;
  padding: 32px 24px 16px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.bienvenida {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px 40px;
  padding: 0 0 8px;
}
.saludo h1 {
  margin: 0;
  line-height: 1.1;
  color: #0b2f6b;
}
.bienvenido {
  display: block;
  font-size: 28px;
  font-weight: 400;
}
.nombre {
  display: block;
  font-size: 44px;
  font-weight: 800;
  font-style: italic;
}
.nombre em {
  color: #f9730c;
}
.lema {
  margin: 8px 0 6px;
  font-size: 17px;
  font-weight: 700;
  color: #4f648c;
}
.linea {
  display: block;
  width: 84px;
  height: 5px;
  border-radius: 3px;
  background: #f9730c;
}

.versiculo {
  margin: 0 0 0 auto;
  padding: 8px 0 8px 28px;
  border-left: 3px solid #f9730c;
}
.versiculo p {
  margin: 0 0 6px;
  font-size: 26px;
  font-style: italic;
  font-weight: 600;
  color: #0b2f6b;
}
.versiculo cite {
  font-size: 17px;
  font-style: normal;
  color: #1d4e9d;
}

.tarjetas {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 440px), 1fr));
  gap: 20px 24px;
}

@media (max-width: 768px) {
  .contenedor {
    padding: 16px;
  }
  .bienvenida {
    gap: 16px;
  }
  .bienvenido {
    font-size: 26px;
  }
  .nombre {
    font-size: 38px;
  }
  .versiculo {
    margin-left: 0;
    padding-left: 16px;
  }
  .versiculo p {
    font-size: 22px;
  }
  .versiculo cite {
    font-size: 16px;
  }
}
</style>
