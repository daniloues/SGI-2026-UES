<script setup>
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import Toast from 'primevue/toast';
import ConfirmDialog from 'primevue/confirmdialog';
import api from './api';

const route = useRoute();
const modo = ref('—');

const fechaHoy = new Date().toLocaleDateString('es-SV', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric'
});

onMounted(async () => {
  try {
    const salud = await api.salud();
    modo.value = salud.modo;
  } catch {
    modo.value = 'sin conexión';
  }
});
</script>

<template>
  <div class="disposicion">
    <aside class="barra-lateral">
      <div class="logo">
        <div class="logo-icono"><i class="pi pi-wrench"></i></div>
        <div>
          <div class="logo-nombre">FerreDSS</div>
          <div class="logo-sub">SISTEMA DE APOYO A DECISIONES</div>
        </div>
      </div>

      <nav class="menu">
        <div class="menu-titulo">Gerencia</div>
        <RouterLink to="/"><i class="pi pi-home"></i> Panel General</RouterLink>
        <div class="menu-titulo">Módulos DSS</div>
        <RouterLink to="/inventario"><i class="pi pi-box"></i> Inventario</RouterLink>
        <RouterLink to="/ventas"><i class="pi pi-chart-line"></i> Ventas</RouterLink>
        <div class="menu-titulo">Sistema</div>
        <RouterLink to="/simulacion"><i class="pi pi-database"></i> Simulación</RouterLink>
      </nav>

      <div class="barra-lateral-pie">
        <span class="chip-modo" :class="modo"><i class="pi pi-circle-fill" style="font-size: 0.5rem"></i> Persistencia: {{ modo }}</span>
        <span>Ferretería El Constructor</span>
        <span>Proyecto académico · UES 2026</span>
      </div>
    </aside>

    <div class="contenido">
      <header class="barra-superior">
        <div>
          <h1 class="titulo-pagina">{{ route.meta.titulo }}</h1>
          <p class="subtitulo-pagina">{{ route.meta.subtitulo }}</p>
        </div>
        <div class="barra-superior-derecha">
          <span style="text-transform: capitalize"><i class="pi pi-calendar" style="margin-right: 6px"></i>{{ fechaHoy }}</span>
          <div class="avatar">G</div>
        </div>
      </header>

      <main class="pagina">
        <RouterView />
      </main>
    </div>

    <Toast position="top-right" />
    <ConfirmDialog />
  </div>
</template>
