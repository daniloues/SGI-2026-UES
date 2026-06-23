<script setup>
import { computed, onMounted, ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from 'primevue/useconfirm';
import Chart from 'primevue/chart';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import Tag from 'primevue/tag';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import Select from 'primevue/select';
import ProgressSpinner from 'primevue/progressspinner';
import KpiCard from '../components/KpiCard.vue';
import PanelHallazgos from '../components/PanelHallazgos.vue';
import EstadoVacio from '../components/EstadoVacio.vue';
import api, { mensajeError } from '../api';
import { moneda, numero, fechaCorta, PALETA, ETIQUETA_ESTADO } from '../utils/format';

const toast = useToast();
const confirm = useConfirm();

const cargando = ref(true);
const datos = ref(null);
const hallazgos = ref(null);
const busqueda = ref('');
const categoriaFiltro = ref(null);

// Categorías sugeridas para el formulario de nuevo producto.
const CATEGORIAS = [
  'Herramientas Manuales',
  'Herramientas Eléctricas',
  'Tornillería y Fijaciones',
  'Pinturas y Acabados',
  'Electricidad',
  'Fontanería',
  'Construcción'
];

async function cargar() {
  cargando.value = true;
  try {
    const [inv, hl] = await Promise.all([api.dashboardInventario(), api.dashboardHallazgos('inventario')]);
    datos.value = inv;
    hallazgos.value = hl;
  } finally {
    cargando.value = false;
  }
}

onMounted(cargar);

const categoriasExistentes = computed(() =>
  datos.value ? [...new Set(datos.value.productos.map((p) => p.categoria))].sort() : []
);

const productosFiltrados = computed(() => {
  if (!datos.value) return [];
  const q = busqueda.value.trim().toLowerCase();
  return datos.value.productos.filter((p) => {
    if (categoriaFiltro.value && p.categoria !== categoriaFiltro.value) return false;
    if (q && !`${p.nombre} ${p.sku}`.toLowerCase().includes(q)) return false;
    return true;
  });
});

const graficoCategorias = computed(() => ({
  labels: datos.value.distribucionCategoria.map((c) => c.categoria),
  datasets: [
    {
      data: datos.value.distribucionCategoria.map((c) => c.valor),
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
    legend: { position: 'right', labels: { boxWidth: 10, font: { size: 11 } } },
    tooltip: { callbacks: { label: (ctx) => ` ${ctx.label}: ${moneda(ctx.parsed)}` } }
  }
};

// ── Reabastecimiento ──
const dialogoReab = ref(false);
const productoReab = ref(null);
const cantidadReab = ref(10);

function abrirReabastecer(producto) {
  productoReab.value = producto;
  cantidadReab.value = Math.max(producto.stockMinimo * 2 - producto.stock, 1);
  dialogoReab.value = true;
}

async function confirmarReabastecer() {
  try {
    await api.reabastecerProducto(productoReab.value._id, cantidadReab.value);
    dialogoReab.value = false;
    toast.add({ severity: 'success', summary: 'Stock actualizado', detail: `Se agregaron ${cantidadReab.value} unidades a "${productoReab.value.nombre}".`, life: 3500 });
    await cargar();
  } catch (err) {
    toast.add({ severity: 'error', summary: 'Error', detail: mensajeError(err), life: 4500 });
  }
}

// ── Nuevo producto ──
const dialogoNuevo = ref(false);
const guardando = ref(false);
const nuevo = ref({});

function abrirNuevo() {
  nuevo.value = { nombre: '', sku: '', categoria: null, unidad: 'unidad', precioCosto: null, precioVenta: null, stock: 0, stockMinimo: 5 };
  dialogoNuevo.value = true;
}

async function guardarNuevo() {
  if (!nuevo.value.nombre || !nuevo.value.categoria || nuevo.value.precioCosto == null || nuevo.value.precioVenta == null) {
    toast.add({ severity: 'warn', summary: 'Datos incompletos', detail: 'Nombre, categoría y precios son obligatorios.', life: 4000 });
    return;
  }
  guardando.value = true;
  try {
    await api.crearProducto(nuevo.value);
    dialogoNuevo.value = false;
    toast.add({ severity: 'success', summary: 'Producto creado', detail: `"${nuevo.value.nombre}" agregado al catálogo.`, life: 3500 });
    await cargar();
  } catch (err) {
    toast.add({ severity: 'error', summary: 'Error', detail: mensajeError(err), life: 4500 });
  } finally {
    guardando.value = false;
  }
}

function eliminar(producto) {
  confirm.require({
    header: 'Eliminar producto',
    message: `¿Eliminar "${producto.nombre}" del catálogo? Sus ventas históricas se conservan.`,
    icon: 'pi pi-trash',
    acceptProps: { label: 'Eliminar', severity: 'danger' },
    rejectProps: { label: 'Cancelar', severity: 'secondary', outlined: true },
    accept: async () => {
      await api.eliminarProducto(producto._id);
      toast.add({ severity: 'info', summary: 'Producto eliminado', detail: producto.nombre, life: 3000 });
      await cargar();
    }
  });
}
</script>

<template>
  <div v-if="cargando" style="display: grid; place-items: center; padding: 80px">
    <ProgressSpinner />
  </div>

  <template v-else-if="datos && datos.productos.length > 0">
    <div class="grilla-kpi">
      <KpiCard titulo="Valor del inventario" :valor="moneda(datos.kpis.valorTotal)" icono="pi-box" color="#0ea5e9" :nota="`${numero(datos.kpis.unidadesTotales)} unidades · ${datos.kpis.totalSkus} SKU`" />
      <KpiCard titulo="Valor inmovilizado" :valor="moneda(datos.kpis.valorInmovilizado)" icono="pi-lock" color="#eab308" :nota="`${datos.kpis.pctInmovilizado}% del inventario`" />
      <KpiCard titulo="Stock crítico" :valor="String(datos.kpis.criticos)" icono="pi-exclamation-circle" color="#dc2626" nota="bajo el punto de reorden" />
      <KpiCard titulo="Baja rotación" :valor="String(datos.kpis.enBajaRotacion)" icono="pi-clock" color="#8b5cf6" nota="60+ días sin venta" />
    </div>

    <PanelHallazgos
      v-if="hallazgos && hallazgos.total > 0"
      :hallazgos="hallazgos.hallazgos"
      :conteo="hallazgos.conteo"
      :limite="4"
      titulo="Alertas de inventario"
      subtitulo="Riesgos de quiebre, exceso y capital inmovilizado detectados automáticamente"
    />

    <div class="grilla-2">
      <div class="tarjeta">
        <div class="tarjeta-encabezado">
          <div>
            <h2 class="tarjeta-titulo"><i class="pi pi-chart-pie"></i> Distribución por categoría</h2>
            <p class="tarjeta-nota">Valor del inventario a costo</p>
          </div>
        </div>
        <div class="contenedor-grafico-compacto">
          <Chart type="doughnut" :data="graficoCategorias" :options="opcionesDona" style="height: 100%" />
        </div>
      </div>

      <div class="tarjeta">
        <div class="tarjeta-encabezado">
          <div>
            <h2 class="tarjeta-titulo"><i class="pi pi-clock"></i> Baja rotación — decisión de liquidación</h2>
            <p class="tarjeta-nota">Capital inmovilizado que conviene recuperar</p>
          </div>
        </div>
        <p v-if="datos.bajaRotacion.length === 0" class="texto-suave sin-margen">No hay productos en baja rotación. ✔</p>
        <DataTable v-else :value="datos.bajaRotacion" size="small">
          <Column field="nombre" header="Producto" />
          <Column header="Sin venta" class="texto-derecha">
            <template #body="{ data }">{{ data.diasSinVenta === null ? 'Nunca vendido' : data.diasSinVenta + ' días' }}</template>
          </Column>
          <Column header="Inmovilizado" class="texto-derecha">
            <template #body="{ data }">{{ moneda(data.valorInmovilizado) }}</template>
          </Column>
          <Column header="Sugerencia" style="width: 110px">
            <template #body="{ data }">
              <Tag :value="data.sugerencia" :severity="data.sugerencia === 'Liquidar' ? 'danger' : 'warn'" />
            </template>
          </Column>
        </DataTable>
      </div>
    </div>

    <div class="tarjeta">
      <div class="tarjeta-encabezado">
        <div>
          <h2 class="tarjeta-titulo"><i class="pi pi-list"></i> Catálogo y niveles de stock</h2>
          <p class="tarjeta-nota">{{ productosFiltrados.length }} producto(s)</p>
        </div>
        <div style="display: flex; gap: 10px; flex-wrap: wrap">
          <InputText v-model="busqueda" placeholder="Buscar por nombre o SKU…" style="width: 220px" />
          <Select v-model="categoriaFiltro" :options="categoriasExistentes" placeholder="Todas las categorías" show-clear style="width: 210px" />
          <Button label="Nuevo producto" icon="pi pi-plus" severity="warn" @click="abrirNuevo" />
        </div>
      </div>

      <DataTable :value="productosFiltrados" paginator :rows="10" size="small" data-key="_id" sort-field="nombre" :sort-order="1">
        <Column field="sku" header="SKU" sortable style="width: 90px" />
        <Column field="nombre" header="Producto" sortable />
        <Column field="categoria" header="Categoría" sortable />
        <Column header="Costo" class="texto-derecha" sortable sort-field="precioCosto">
          <template #body="{ data }">{{ moneda(data.precioCosto) }}</template>
        </Column>
        <Column header="Venta" class="texto-derecha" sortable sort-field="precioVenta">
          <template #body="{ data }">{{ moneda(data.precioVenta) }}</template>
        </Column>
        <Column header="Margen" class="texto-derecha" sortable sort-field="margenPct">
          <template #body="{ data }">{{ data.margenPct }}%</template>
        </Column>
        <Column header="Stock" class="texto-derecha" sortable sort-field="stock">
          <template #body="{ data }">
            <b>{{ numero(data.stock) }}</b> <small class="texto-suave">/ mín. {{ data.stockMinimo }}</small>
          </template>
        </Column>
        <Column header="Estado" sortable sort-field="estado" style="width: 100px">
          <template #body="{ data }">
            <Tag :value="ETIQUETA_ESTADO[data.estado].texto" :severity="ETIQUETA_ESTADO[data.estado].severidad" />
          </template>
        </Column>
        <Column header="Últ. venta" sortable sort-field="ultimaVenta">
          <template #body="{ data }">{{ fechaCorta(data.ultimaVenta) }}</template>
        </Column>
        <Column header="" style="width: 100px">
          <template #body="{ data }">
            <Button icon="pi pi-cart-plus" text rounded severity="info" title="Reabastecer" @click="abrirReabastecer(data)" />
            <Button icon="pi pi-trash" text rounded severity="danger" title="Eliminar" @click="eliminar(data)" />
          </template>
        </Column>
      </DataTable>
    </div>

    <!-- Diálogo: reabastecer -->
    <Dialog v-model:visible="dialogoReab" modal header="Reabastecer producto" style="width: 380px">
      <div v-if="productoReab" style="display: flex; flex-direction: column; gap: 14px">
        <div>
          <b>{{ productoReab.nombre }}</b>
          <p class="texto-suave sin-margen">Stock actual: {{ productoReab.stock }} · mínimo: {{ productoReab.stockMinimo }}</p>
        </div>
        <div>
          <label style="display: block; margin-bottom: 6px">Unidades a ingresar</label>
          <InputNumber v-model="cantidadReab" :min="1" show-buttons style="width: 100%" />
        </div>
        <small class="texto-suave">Costo estimado de la compra: {{ moneda((cantidadReab || 0) * productoReab.precioCosto) }}</small>
      </div>
      <template #footer>
        <Button label="Cancelar" severity="secondary" outlined @click="dialogoReab = false" />
        <Button label="Confirmar ingreso" icon="pi pi-check" severity="warn" @click="confirmarReabastecer" />
      </template>
    </Dialog>

    <!-- Diálogo: nuevo producto -->
    <Dialog v-model:visible="dialogoNuevo" modal header="Nuevo producto" style="width: 520px">
      <div class="formulario">
        <div class="campo doble">
          <label>Nombre *</label>
          <InputText v-model="nuevo.nombre" placeholder="Ej. Llave ajustable 10 pulgadas" />
        </div>
        <div class="campo">
          <label>SKU</label>
          <InputText v-model="nuevo.sku" placeholder="(autogenerado)" />
        </div>
        <div class="campo">
          <label>Categoría *</label>
          <Select v-model="nuevo.categoria" :options="CATEGORIAS" editable placeholder="Seleccionar…" />
        </div>
        <div class="campo">
          <label>Precio costo (USD) *</label>
          <InputNumber v-model="nuevo.precioCosto" mode="currency" currency="USD" locale="es-SV" :min="0" />
        </div>
        <div class="campo">
          <label>Precio venta (USD) *</label>
          <InputNumber v-model="nuevo.precioVenta" mode="currency" currency="USD" locale="es-SV" :min="0" />
        </div>
        <div class="campo">
          <label>Stock inicial</label>
          <InputNumber v-model="nuevo.stock" :min="0" show-buttons />
        </div>
        <div class="campo">
          <label>Stock mínimo (reorden)</label>
          <InputNumber v-model="nuevo.stockMinimo" :min="0" show-buttons />
        </div>
        <div class="campo">
          <label>Unidad de medida</label>
          <InputText v-model="nuevo.unidad" placeholder="unidad, caja, galón…" />
        </div>
      </div>
      <template #footer>
        <Button label="Cancelar" severity="secondary" outlined @click="dialogoNuevo = false" />
        <Button label="Guardar producto" icon="pi pi-check" severity="warn" :loading="guardando" @click="guardarNuevo" />
      </template>
    </Dialog>
  </template>

  <EstadoVacio v-else mensaje="El catálogo está vacío. Carga los datos de demostración o crea productos manualmente desde Simulación." />
</template>

<style scoped>
.formulario {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.campo {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.campo.doble {
  grid-column: span 2;
}

.campo label {
  font-size: 0.8rem;
  color: var(--fd-texto-suave);
}

.campo :deep(.p-inputtext),
.campo :deep(.p-select),
.campo :deep(.p-inputnumber) {
  width: 100%;
}
</style>
