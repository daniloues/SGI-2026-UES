<script setup>
defineProps({
  titulo: { type: String, required: true },
  valor: { type: String, required: true },
  icono: { type: String, default: 'pi-chart-bar' },
  color: { type: String, default: '#f97316' },
  // Variación porcentual respecto al período anterior (null = no aplica).
  delta: { type: Number, default: null },
  notaDelta: { type: String, default: '' },
  nota: { type: String, default: '' }
});
</script>

<template>
  <div class="tarjeta kpi">
    <div class="kpi-icono" :style="{ background: color + '1a', color }">
      <i class="pi" :class="icono"></i>
    </div>
    <div class="kpi-cuerpo">
      <span class="kpi-titulo">{{ titulo }}</span>
      <span class="kpi-valor">{{ valor }}</span>
      <span v-if="delta !== null" class="kpi-delta" :class="delta >= 0 ? 'positivo' : 'negativo'">
        <i class="pi" :class="delta >= 0 ? 'pi-arrow-up-right' : 'pi-arrow-down-right'"></i>
        {{ Math.abs(delta).toFixed(1) }}%
        <span v-if="notaDelta" class="kpi-delta-nota">{{ notaDelta }}</span>
      </span>
      <span v-else-if="nota" class="kpi-nota">{{ nota }}</span>
    </div>
  </div>
</template>

<style scoped>
.kpi {
  display: flex;
  gap: 14px;
  align-items: flex-start;
}

.kpi-icono {
  width: 46px;
  height: 46px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-size: 1.15rem;
  flex-shrink: 0;
}

.kpi-cuerpo {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.kpi-titulo {
  font-size: 0.78rem;
  color: var(--fd-texto-suave);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.kpi-valor {
  font-size: 1.45rem;
  font-weight: 750;
  line-height: 1.15;
}

.kpi-delta {
  font-size: 0.78rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.kpi-delta .pi {
  font-size: 0.7rem;
}

.kpi-delta.positivo {
  color: #16a34a;
}

.kpi-delta.negativo {
  color: #dc2626;
}

.kpi-delta-nota,
.kpi-nota {
  color: var(--fd-texto-suave);
  font-weight: 400;
  font-size: 0.75rem;
}
</style>
