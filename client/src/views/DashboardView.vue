<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import Chart from 'primevue/chart';
import Tag from 'primevue/tag';
import Message from 'primevue/message';
import ProgressSpinner from 'primevue/progressspinner';
import Button from 'primevue/button';
import KpiCard from '../components/KpiCard.vue';
import EstadoVacio from '../components/EstadoVacio.vue';
import api from '../api';
import { moneda, numero, PALETA, ETIQUETA_ESTADO } from '../utils/format';

const router = useRouter();
const cargando = ref(true);
const datos = ref(null);

const hayDatos = computed(
  () => datos.value && (datos.value.inventario.distribucionCategoria.length > 0 || datos.value.ventas.tendenciaMensual.some((m) => m.total > 0))
);

const graficoTendencia = computed(() => ({
  labels: datos.value.ventas.tendenciaMensual.map((m) => m.etiqueta),
  datasets: [
    {
      label: 'Ventas (USD)',
      data: datos.value.ventas.tendenciaMensual.map((m) => m.total),
      borderColor: '#f97316',
      backgroundColor: 'rgba(249, 115, 22, 0.12)',
      fill: true,
      tension: 0.35,
      pointRadius: 3
    }
  ]
}));

const opcionesTendencia = {
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    y: { ticks: { callback: (v) => '$' + v.toLocaleString() }, grid: { color: '#f1f5f9' } },
    x: { grid: { display: false } }
  }
};

const graficoCategorias = computed(() => ({
  labels: datos.value.inventario.distribucionCategoria.map((c) => c.categoria),
  datasets: [
    {
      data: datos.value.inventario.distribucionCategoria.map((c) => c.valor),
      backgroundColor: PALETA,
      borderWidth: 2,
      borderColor: '#ffffff'
    }
  ]
}));

const opcionesDona = {
  maintainAspectRatio: false,
  cutout: '58%',
  plugins: {
    legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } },
    tooltip: { callbacks: { label: (ctx) => ` ${ctx.label}: ${moneda(ctx.parsed)}` } }
  }
};

onMounted(async () => {
  try {
    datos.value = await api.dashboardResumen();
  } finally {
    cargando.value = false;
  }
});
</script>

<template>
  <div v-if="cargando" style="display: grid; place-items: center; padding: 80px">
    <ProgressSpinner />
  </div>

  <template v-else-if="datos && hayDatos">
    <Message v-if="datos.inventario.criticos > 0" severity="warn" icon="pi pi-exclamation-triangle" :closable="false">
      <b>{{ datos.inventario.criticos }}</b> producto(s) en stock crítico requieren reabastecimiento inmediato.
      <a style="cursor: pointer; text-decoration: underline; margin-left: 4px" @click="router.push('/inventario')">Ver inventario</a>
    </Message>

    <div class="grilla-kpi">
      <KpiCard
        titulo="Ventas del mes"
        :valor="moneda(datos.ventas.ventasMes)"
        icono="pi-dollar"
        color="#16a34a"
        :delta="datos.ventas.variacionMensual"
        nota-delta="vs mismo período anterior"
      />
      <KpiCard
        titulo="Valor de inventario"
        :valor="moneda(datos.inventario.valorTotal)"
        icono="pi-box"
        color="#0ea5e9"
        :nota="`${moneda(datos.inventario.valorInmovilizado)} inmovilizado`"
      />
      <KpiCard
        titulo="Alertas de stock"
        :valor="String(datos.inventario.criticos + datos.inventario.bajos)"
        icono="pi-exclamation-triangle"
        color="#dc2626"
        :nota="`${datos.inventario.criticos} críticos · ${datos.inventario.bajos} bajos`"
      />
      <KpiCard
        titulo="Margen promedio"
        :valor="datos.ventas.margenPromedioPct + '%'"
        icono="pi-percentage"
        color="#8b5cf6"
        nota="últimos 90 días"
      />
    </div>

    <div class="grilla-2">
      <div class="tarjeta">
        <div class="tarjeta-encabezado">
          <div>
            <h2 class="tarjeta-titulo"><i class="pi pi-chart-line"></i> Tendencia de ventas</h2>
            <p class="tarjeta-nota">Últimos 12 meses · ingresos mensuales</p>
          </div>
          <Button label="Ver análisis" size="small" text icon="pi pi-arrow-right" icon-pos="right" @click="router.push('/ventas')" />
        </div>
        <div class="contenedor-grafico">
          <Chart type="line" :data="graficoTendencia" :options="opcionesTendencia" style="height: 100%" />
        </div>
      </div>

      <div class="tarjeta">
        <div class="tarjeta-encabezado">
          <div>
            <h2 class="tarjeta-titulo"><i class="pi pi-chart-pie"></i> Inventario por categoría</h2>
            <p class="tarjeta-nota">Valor a costo de adquisición</p>
          </div>
        </div>
        <div class="contenedor-grafico">
          <Chart type="doughnut" :data="graficoCategorias" :options="opcionesDona" style="height: 100%" />
        </div>
      </div>
    </div>

    <div class="grilla-2-igual">
      <div class="tarjeta">
        <div class="tarjeta-encabezado">
          <div>
            <h2 class="tarjeta-titulo"><i class="pi pi-trophy"></i> Top 5 más vendidos</h2>
            <p class="tarjeta-nota">Unidades en los últimos 90 días</p>
          </div>
        </div>
        <table class="tabla-simple">
          <tbody>
            <tr v-for="(p, i) in datos.ventas.topProductos" :key="p.productoId">
              <td class="ranking">{{ i + 1 }}</td>
              <td>
                <div>{{ p.nombre }}</div>
                <small class="texto-suave">{{ p.categoria }}</small>
              </td>
              <td class="texto-derecha">
                <b>{{ numero(p.unidades) }}</b> <small class="texto-suave">uds.</small>
                <div><small class="texto-suave">{{ moneda(p.ingresos) }}</small></div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="tarjeta">
        <div class="tarjeta-encabezado">
          <div>
            <h2 class="tarjeta-titulo"><i class="pi pi-bell"></i> Alertas de reabastecimiento</h2>
            <p class="tarjeta-nota">Productos en o bajo el punto de reorden</p>
          </div>
        </div>
        <p v-if="datos.inventario.alertas.length === 0" class="texto-suave sin-margen">Sin alertas: todos los productos están sobre su stock mínimo. ✔</p>
        <table v-else class="tabla-simple">
          <tbody>
            <tr v-for="a in datos.inventario.alertas" :key="a._id">
              <td>{{ a.nombre }}</td>
              <td class="texto-derecha texto-suave">{{ a.stock }} / mín. {{ a.stockMinimo }}</td>
              <td class="texto-derecha" style="width: 90px">
                <Tag :value="ETIQUETA_ESTADO[a.estado].texto" :severity="ETIQUETA_ESTADO[a.estado].severidad" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </template>

  <EstadoVacio v-else mensaje="Carga el catálogo y el historial simulado para ver el panel gerencial." />
</template>

<style scoped>
.tabla-simple {
  width: 100%;
  border-collapse: collapse;
}

.tabla-simple td {
  padding: 9px 6px;
  border-bottom: 1px solid var(--fd-borde);
  font-size: 0.86rem;
}

.tabla-simple tr:last-child td {
  border-bottom: none;
}

.ranking {
  width: 34px;
  font-weight: 700;
  color: var(--fd-acento);
}
</style>
