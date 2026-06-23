<script setup>
import Button from 'primevue/button';
import { useRouter } from 'vue-router';

defineProps({
  mensaje: {
    type: String,
    default: 'Aún no hay datos cargados en el sistema.'
  }
});

const router = useRouter();
</script>

<template>
  <div class="tarjeta estado-vacio">
    <i class="pi pi-inbox"></i>
    <h3>Sin datos para analizar</h3>
    <p>{{ mensaje }}</p>
    <Button
      label="Ir a Simulación y cargar datos de demostración"
      icon="pi pi-database"
      severity="warn"
      @click="router.push('/simulacion')"
    />
  </div>
</template>
