import axios from 'axios';

const http = axios.create({ baseURL: '/api' });

// Extrae el mensaje de error que envía el backend (o uno genérico).
export function mensajeError(err) {
  return err?.response?.data?.error || 'No se pudo completar la operación. Verifica que el servidor esté activo.';
}

export default {
  // Sistema
  salud: () => http.get('/salud').then((r) => r.data),

  // Productos
  listarProductos: () => http.get('/productos').then((r) => r.data),
  crearProducto: (data) => http.post('/productos', data).then((r) => r.data),
  actualizarProducto: (id, data) => http.patch(`/productos/${id}`, data).then((r) => r.data),
  reabastecerProducto: (id, cantidad) => http.post(`/productos/${id}/reabastecer`, { cantidad }).then((r) => r.data),
  eliminarProducto: (id) => http.delete(`/productos/${id}`),

  // Ventas
  listarVentas: (limit = 50) => http.get('/ventas', { params: { limit } }).then((r) => r.data),
  registrarVenta: (data) => http.post('/ventas', data).then((r) => r.data),

  // Dashboards
  dashboardResumen: () => http.get('/dashboard/resumen').then((r) => r.data),
  dashboardInventario: () => http.get('/dashboard/inventario').then((r) => r.data),
  dashboardVentas: (meses = 12) => http.get('/dashboard/ventas', { params: { meses } }).then((r) => r.data),
  dashboardHallazgos: (modulo) => http.get('/dashboard/hallazgos', { params: modulo ? { modulo } : {} }).then((r) => r.data),

  // Simulación
  estadoSimulacion: () => http.get('/simulacion/estado').then((r) => r.data),
  cargarDatosDemo: (meses = 12) => http.post('/simulacion/seed', { meses }).then((r) => r.data),
  reiniciarDatos: () => http.post('/simulacion/reset').then((r) => r.data)
};
