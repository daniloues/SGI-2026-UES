<script setup>
import { computed, onMounted, ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import Chart from 'primevue/chart';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import Select from 'primevue/select';
import InputNumber from 'primevue/inputnumber';
import DatePicker from 'primevue/datepicker';
import SelectButton from 'primevue/selectbutton';
import ProgressSpinner from 'primevue/progressspinner';
import KpiCard from '../components/KpiCard.vue';
import PanelHallazgos from '../components/PanelHallazgos.vue';
import EstadoVacio from '../components/EstadoVacio.vue';
import api, { mensajeError } from '../api';
import { moneda, numero, fechaHora, PALETA } from '../utils/format';

const toast = useToast();
const cargando = ref(true);
const datos = ref(null);
const hallazgos = ref(null);
const meses = ref(12);
const opcionesMeses = [
  { etiqueta: '6 meses', valor: 6 },
  { etiqueta: '12 meses', valor: 12 },
  { etiqueta: '24 meses', valor: 24 }
];

async function cargar() {
  cargando.value = true;
  try {
    const [ven, hl] = await Promise.all([api.dashboardVentas(meses.value), api.dashboardHallazgos('ventas')]);
    datos.value = ven;
    hallazgos.value = hl;
  } finally {
    cargando.value = false;
  }
}

onMounted(cargar);

const hayVentas = computed(() => datos.value && datos.value.kpis.transacciones90d + datos.value.tendenciaMensual.reduce((s, m) => s + m.transacciones, 0) > 0);

const graficoTendencia = computed(() => ({
  labels: datos.value.tendenciaMensual.map((m) => m.etiqueta),
  datasets: [
    {
      label: 'Ingresos',
      data: datos.value.tendenciaMensual.map((m) => m.total),
      borderColor: '#f97316',
      backgroundColor: 'rgba(249, 115, 22, 0.12)',
      fill: true,
      tension: 0.35
    },
    {
      label: 'Margen bruto',
      data: datos.value.tendenciaMensual.map((m) => m.margen),
      borderColor: '#22c55e',
      backgroundColor: 'transparent',
      borderDash: [6, 4],
      tension: 0.35
    }
  ]
}));

const opcionesTendencia = {
  maintainAspectRatio: false,
  plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } },
  scales: {
    y: { ticks: { callback: (v) => '$' + v.toLocaleString() }, grid: { color: '#f1f5f9' } },
    x: { grid: { display: false } }
  }
};

const graficoTop = computed(() => ({
  labels: datos.value.topProductos.map((p) => (p.nombre.length > 28 ? p.nombre.slice(0, 26) + '…' : p.nombre)),
  datasets: [
    {
      label: 'Unidades vendidas (90 días)',
      data: datos.value.topProductos.map((p) => p.unidades),
      backgroundColor: PALETA[1],
      borderRadius: 4
    }
  ]
}));

const opcionesTop = {
  indexAxis: 'y',
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { color: '#f1f5f9' } },
    y: { grid: { display: false }, ticks: { font: { size: 11 } } }
  }
};

// ── Registrar venta ──
const dialogoVenta = ref(false);
const productos = ref([]);
const venta = ref({ producto: null, cantidad: 1, fecha: new Date() });
const registrando = ref(false);

async function abrirVenta() {
  productos.value = (await api.listarProductos())
    .filter((p) => p.stock > 0)
    .map((p) => ({ ...p, etiqueta: `${p.nombre} — ${moneda(p.precioVenta)} (stock: ${p.stock})` }));
  venta.value = { producto: null, cantidad: 1, fecha: new Date() };
  dialogoVenta.value = true;
}

const totalVenta = computed(() =>
  venta.value.producto ? (venta.value.cantidad || 0) * venta.value.producto.precioVenta : 0
);

async function registrarVenta() {
  if (!venta.value.producto || !venta.value.cantidad) {
    toast.add({ severity: 'warn', summary: 'Datos incompletos', detail: 'Selecciona el producto y la cantidad.', life: 4000 });
    return;
  }
  registrando.value = true;
  try {
    const r = await api.registrarVenta({
      productoId: venta.value.producto._id,
      cantidad: venta.value.cantidad,
      fecha: venta.value.fecha?.toISOString()
    });
    dialogoVenta.value = false;
    toast.add({ severity: 'success', summary: 'Venta registrada', detail: `${r.venta.cantidad} × ${r.venta.nombreProducto} = ${moneda(r.venta.total)}`, life: 4000 });
    await cargar();
  } catch (err) {
    toast.add({ severity: 'error', summary: 'No se registró la venta', detail: mensajeError(err), life: 5000 });
  } finally {
    registrando.value = false;
  }
}
</script>

<template>
  <div v-if="cargando" style="display: grid; place-items: center; padding: 80px">
    <ProgressSpinner />
  </div>

  <template v-else-if="datos && hayVentas">
    <div class="grilla-kpi">
      <KpiCard
        titulo="Ventas del mes"
        :valor="moneda(datos.kpis.ventasMes)"
        icono="pi-dollar"
        color="#16a34a"
        :delta="datos.kpis.variacionMensual"
        nota-delta="vs mismo período anterior"
      />
      <KpiCard
        titulo="Trimestre móvil"
        :valor="moneda(datos.kpis.ventasTrimestre)"
        icono="pi-calendar"
        color="#0ea5e9"
        :delta="datos.kpis.variacionTrimestral"
        nota-delta="vs 90 días previos"
      />
      <KpiCard titulo="Ticket promedio" :valor="moneda(datos.kpis.ticketPromedio)" icono="pi-receipt" color="#eab308" :nota="`${numero(datos.kpis.transacciones90d)} transacciones en 90 días`" />
      <KpiCard titulo="Margen promedio" :valor="datos.kpis.margenPromedioPct + '%'" icono="pi-percentage" color="#8b5cf6" nota="sobre ingresos · 90 días" />
    </div>

    <PanelHallazgos
      v-if="hallazgos && hallazgos.total > 0"
      :hallazgos="hallazgos.hallazgos"
      :conteo="hallazgos.conteo"
      :limite="4"
      titulo="Señales de ventas"
      subtitulo="Productos en auge, caídas, márgenes y momentum de categorías"
    />

    <div class="tarjeta">
      <div class="tarjeta-encabezado">
        <div>
          <h2 class="tarjeta-titulo"><i class="pi pi-chart-line"></i> Tendencia y estacionalidad</h2>
          <p class="tarjeta-nota">Ingresos y margen bruto por mes — útil para detectar temporadas altas</p>
        </div>
        <div style="display: flex; gap: 10px; align-items: center">
          <SelectButton v-model="meses" :options="opcionesMeses" option-label="etiqueta" option-value="valor" :allow-empty="false" @change="cargar" />
          <Button label="Registrar venta" icon="pi pi-plus" severity="warn" @click="abrirVenta" />
        </div>
      </div>
      <div class="contenedor-grafico">
        <Chart type="line" :data="graficoTendencia" :options="opcionesTendencia" style="height: 100%" />
      </div>
    </div>

    <div class="grilla-2-igual">
      <div class="tarjeta">
        <div class="tarjeta-encabezado">
          <div>
            <h2 class="tarjeta-titulo"><i class="pi pi-trophy"></i> Ranking de más vendidos</h2>
            <p class="tarjeta-nota">Top 10 por unidades · últimos 90 días</p>
          </div>
        </div>
        <div class="contenedor-grafico">
          <Chart type="bar" :data="graficoTop" :options="opcionesTop" style="height: 100%" />
        </div>
      </div>

      <div class="tarjeta">
        <div class="tarjeta-encabezado">
          <div>
            <h2 class="tarjeta-titulo"><i class="pi pi-star-fill" style="color: #eab308"></i> Productos estrella</h2>
            <p class="tarjeta-nota">Mayor aporte de margen bruto · últimos 90 días</p>
          </div>
        </div>
        <DataTable :value="datos.estrellas" size="small">
          <Column header="#" style="width: 40px">
            <template #body="{ index }">
              <b style="color: #eab308">{{ index + 1 }}</b>
            </template>
          </Column>
          <Column field="nombre" header="Producto" />
          <Column header="Margen %" class="texto-derecha">
            <template #body="{ data }">{{ data.margenPct }}%</template>
          </Column>
          <Column header="Unidades" class="texto-derecha">
            <template #body="{ data }">{{ numero(data.unidades) }}</template>
          </Column>
          <Column header="Margen total" class="texto-derecha">
            <template #body="{ data }">
              <b>{{ moneda(data.margenTotal) }}</b>
            </template>
          </Column>
        </DataTable>

        <div class="tarjeta-encabezado" style="margin-top: 22px">
          <div>
            <h2 class="tarjeta-titulo"><i class="pi pi-tags"></i> Ingresos por categoría</h2>
            <p class="tarjeta-nota">Últimos 90 días</p>
          </div>
        </div>
        <div v-for="(c, i) in datos.ventasPorCategoria" :key="c.categoria" class="barra-categoria">
          <span class="barra-categoria-nombre">{{ c.categoria }}</span>
          <div class="barra-categoria-pista">
            <div
              class="barra-categoria-relleno"
              :style="{ width: (c.total / datos.ventasPorCategoria[0].total) * 100 + '%', background: PALETA[i % PALETA.length] }"
            ></div>
          </div>
          <span class="barra-categoria-valor">{{ moneda(c.total) }}</span>
        </div>
      </div>
    </div>

    <div class="tarjeta">
      <div class="tarjeta-encabezado">
        <div>
          <h2 class="tarjeta-titulo"><i class="pi pi-history"></i> Transacciones recientes</h2>
          <p class="tarjeta-nota">Últimas 15 ventas registradas</p>
        </div>
      </div>
      <DataTable :value="datos.recientes" size="small">
        <Column header="Fecha">
          <template #body="{ data }">{{ fechaHora(data.fecha) }}</template>
        </Column>
        <Column field="nombreProducto" header="Producto" />
        <Column field="categoria" header="Categoría" />
        <Column header="Cantidad" class="texto-derecha">
          <template #body="{ data }">{{ numero(data.cantidad) }}</template>
        </Column>
        <Column header="Precio unit." class="texto-derecha">
          <template #body="{ data }">{{ moneda(data.precioUnitario) }}</template>
        </Column>
        <Column header="Total" class="texto-derecha">
          <template #body="{ data }">
            <b>{{ moneda(data.total) }}</b>
          </template>
        </Column>
      </DataTable>
    </div>

  </template>

  <template v-else>
    <div class="tarjeta-encabezado" style="justify-content: flex-end">
      <Button label="Registrar venta" icon="pi pi-plus" severity="warn" @click="abrirVenta" />
    </div>
    <EstadoVacio mensaje="No hay ventas registradas. Carga el historial simulado o registra ventas manualmente." />
  </template>

  <!-- Diálogo: registrar venta (compartido por ambos estados) -->
  <Dialog v-model:visible="dialogoVenta" modal header="Registrar venta" style="width: 460px">
    <div style="display: flex; flex-direction: column; gap: 14px">
      <div class="campo">
        <label>Producto *</label>
        <Select v-model="venta.producto" :options="productos" option-label="etiqueta" filter placeholder="Buscar producto…" />
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px">
        <div class="campo">
          <label>Cantidad *</label>
          <InputNumber v-model="venta.cantidad" :min="1" :max="venta.producto?.stock || 9999" show-buttons />
        </div>
        <div class="campo">
          <label>Fecha</label>
          <DatePicker v-model="venta.fecha" :max-date="new Date()" show-icon date-format="dd/mm/yy" />
        </div>
      </div>
      <div v-if="venta.producto" class="resumen-venta">
        <span>Total de la venta</span>
        <b>{{ moneda(totalVenta) }}</b>
      </div>
    </div>
    <template #footer>
      <Button label="Cancelar" severity="secondary" outlined @click="dialogoVenta = false" />
      <Button label="Registrar" icon="pi pi-check" severity="warn" :loading="registrando" @click="registrarVenta" />
    </template>
  </Dialog>
</template>

<style scoped>
.campo {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.campo label {
  font-size: 0.8rem;
  color: var(--fd-texto-suave);
}

.campo :deep(.p-select),
.campo :deep(.p-inputnumber),
.campo :deep(.p-datepicker) {
  width: 100%;
}

.resumen-venta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff7ed;
  border: 1px solid #fed7aa;
  border-radius: 8px;
  padding: 10px 14px;
  font-size: 1rem;
}

.barra-categoria {
  display: grid;
  grid-template-columns: 170px 1fr 90px;
  gap: 10px;
  align-items: center;
  padding: 5px 0;
  font-size: 0.82rem;
}

.barra-categoria-nombre {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.barra-categoria-pista {
  background: #f1f5f9;
  border-radius: 999px;
  height: 10px;
  overflow: hidden;
}

.barra-categoria-relleno {
  height: 100%;
  border-radius: 999px;
}

.barra-categoria-valor {
  text-align: right;
  color: var(--fd-texto-suave);
}
</style>
