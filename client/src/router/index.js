import { createRouter, createWebHistory } from 'vue-router';

const routes = [
  {
    path: '/',
    name: 'panel',
    component: () => import('../views/DashboardView.vue'),
    meta: { titulo: 'Panel General', subtitulo: 'Resumen ejecutivo de la operación' }
  },
  {
    path: '/inventario',
    name: 'inventario',
    component: () => import('../views/InventarioView.vue'),
    meta: { titulo: 'Inteligencia de Inventario', subtitulo: 'Rotación, reorden y valor inmovilizado' }
  },
  {
    path: '/ventas',
    name: 'ventas',
    component: () => import('../views/VentasView.vue'),
    meta: { titulo: 'Análisis de Ventas', subtitulo: 'Tendencias, rankings y productos estrella' }
  },
  {
    path: '/simulacion',
    name: 'simulacion',
    component: () => import('../views/SimulacionView.vue'),
    meta: { titulo: 'Datos de Simulación', subtitulo: 'Carga y reinicio de escenarios de demostración' }
  }
];

export default createRouter({
  history: createWebHistory(),
  routes
});
