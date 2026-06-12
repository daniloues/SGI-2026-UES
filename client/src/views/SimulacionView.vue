<script setup>
import { onMounted, ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from 'primevue/useconfirm';
import Button from 'primevue/button';
import Select from 'primevue/select';
import Tag from 'primevue/tag';
import api, { mensajeError } from '../api';
import { numero, fechaCorta } from '../utils/format';

const toast = useToast();
const confirm = useConfirm();

const estado = ref(null);
const meses = ref(12);
const opcionesMeses = [
  { etiqueta: '6 meses de historial', valor: 6 },
  { etiqueta: '12 meses de historial', valor: 12 },
  { etiqueta: '24 meses de historial', valor: 24 }
];
const cargandoSeed = ref(false);

async function refrescar() {
  estado.value = await api.estadoSimulacion();
}

onMounted(refrescar);

async function cargarDatos() {
  cargandoSeed.value = true;
  try {
    const r = await api.cargarDatosDemo(meses.value);
    toast.add({ severity: 'success', summary: 'Escenario generado', detail: `${r.productos} productos y ${numero(r.ventas)} ventas simuladas.`, life: 5000 });
    await refrescar();
  } catch (err) {
    toast.add({ severity: 'error', summary: 'Error', detail: mensajeError(err), life: 5000 });
  } finally {
    cargandoSeed.value = false;
  }
}

function reiniciar() {
  confirm.require({
    header: 'Reiniciar datos',
    message: 'Se eliminarán todos los productos y ventas del sistema. ¿Continuar?',
    icon: 'pi pi-exclamation-triangle',
    acceptProps: { label: 'Sí, eliminar todo', severity: 'danger' },
    rejectProps: { label: 'Cancelar', severity: 'secondary', outlined: true },
    accept: async () => {
      await api.reiniciarDatos();
      toast.add({ severity: 'info', summary: 'Sistema reiniciado', detail: 'Todos los datos fueron eliminados.', life: 4000 });
      await refrescar();
    }
  });
}
</script>

<template>
  <div class="grilla-2-igual">
    <div class="tarjeta">
      <div class="tarjeta-encabezado">
        <div>
          <h2 class="tarjeta-titulo"><i class="pi pi-database"></i> Generador de escenarios</h2>
          <p class="tarjeta-nota">Inyección de datos ficticios para la demostración</p>
        </div>
      </div>

      <p class="texto-suave">
        Carga un catálogo típico de ferretería (37 productos en 7 categorías) y genera un historial de
        ventas simulado con <b>estacionalidad realista</b>: construcción en época seca, fontanería en época
        lluviosa, pinturas e iluminación hacia fin de año. El escenario incluye a propósito productos en
        <b>stock crítico</b> y de <b>baja rotación</b> para ejercitar las decisiones del DSS.
      </p>

      <div style="display: flex; gap: 12px; flex-wrap: wrap; margin-top: 16px">
        <Select v-model="meses" :options="opcionesMeses" option-label="etiqueta" option-value="valor" style="width: 220px" />
        <Button :label="cargandoSeed ? 'Generando…' : 'Cargar datos de demostración'" icon="pi pi-play" severity="warn" :loading="cargandoSeed" @click="cargarDatos" />
      </div>
      <p class="texto-suave" style="font-size: 0.78rem; margin-top: 12px">
        <i class="pi pi-info-circle"></i> La generación reemplaza los datos existentes. El generador usa una
        semilla fija, por lo que cada ejecución produce el mismo escenario (reproducible en la defensa del proyecto).
      </p>

      <hr style="border: none; border-top: 1px solid var(--fd-borde); margin: 18px 0" />

      <div class="tarjeta-encabezado" style="margin-bottom: 8px">
        <h2 class="tarjeta-titulo" style="color: #dc2626"><i class="pi pi-trash" style="color: #dc2626"></i> Zona de reinicio</h2>
      </div>
      <p class="texto-suave sin-margen" style="margin-bottom: 12px">Elimina catálogo y ventas para iniciar desde cero (ingreso 100 % manual).</p>
      <Button label="Reiniciar todos los datos" icon="pi pi-trash" severity="danger" outlined @click="reiniciar" />
    </div>

    <div style="display: flex; flex-direction: column; gap: 20px">
      <div class="tarjeta">
        <div class="tarjeta-encabezado">
          <div>
            <h2 class="tarjeta-titulo"><i class="pi pi-server"></i> Estado del conjunto de datos</h2>
            <p class="tarjeta-nota">Lo que el sistema tiene cargado ahora mismo</p>
          </div>
        </div>
        <div v-if="estado" class="estado-grid">
          <div class="dato">
            <span class="dato-valor">{{ numero(estado.productos) }}</span>
            <span class="dato-nombre">Productos en catálogo</span>
          </div>
          <div class="dato">
            <span class="dato-valor">{{ numero(estado.ventas) }}</span>
            <span class="dato-nombre">Transacciones de venta</span>
          </div>
          <div class="dato">
            <span class="dato-valor" style="font-size: 1rem; padding-top: 6px">
              {{ estado.rangoVentas ? fechaCorta(estado.rangoVentas.desde) + ' → ' + fechaCorta(estado.rangoVentas.hasta) : '—' }}
            </span>
            <span class="dato-nombre">Rango del historial</span>
          </div>
          <div class="dato">
            <Tag :value="estado.modo === 'mongodb' ? 'MongoDB' : 'Memoria (demo)'" :severity="estado.modo === 'mongodb' ? 'info' : 'success'" style="margin-top: 8px" />
            <span class="dato-nombre">Persistencia activa</span>
          </div>
        </div>
      </div>

      <div class="tarjeta">
        <div class="tarjeta-encabezado">
          <div>
            <h2 class="tarjeta-titulo"><i class="pi pi-sitemap"></i> Metodología de simulación</h2>
            <p class="tarjeta-nota">Flujo de datos del DSS</p>
          </div>
        </div>
        <ol class="flujo">
          <li>
            <b>Entrada.</b> Formularios de inyección manual (productos y ventas) o generador de escenarios
            con datos ficticios.
          </li>
          <li>
            <b>Procesamiento.</b> El backend agrupa los datos, simula el paso del tiempo y calcula
            indicadores: rotación, puntos de reorden, márgenes y tendencias.
          </li>
          <li>
            <b>Salida.</b> Dashboards con KPIs, alertas y gráficos que permiten ensayar decisiones de
            liquidación, reabastecimiento y promoción.
          </li>
        </ol>
      </div>
    </div>
  </div>
</template>

<style scoped>
.estado-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.dato {
  display: flex;
  flex-direction: column;
  gap: 2px;
  border: 1px solid var(--fd-borde);
  border-radius: 10px;
  padding: 12px 14px;
}

.dato-valor {
  font-size: 1.5rem;
  font-weight: 750;
}

.dato-nombre {
  font-size: 0.75rem;
  color: var(--fd-texto-suave);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.flujo {
  margin: 0;
  padding-left: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 0.88rem;
  color: var(--fd-texto);
}
</style>
