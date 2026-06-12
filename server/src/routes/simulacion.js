const { Router } = require('express');
const store = require('../store');
const { CATALOGO, generarVentasHistoricas } = require('../seed/demoData');

const router = Router();

// Estado del conjunto de datos (para la vista de Simulación).
router.get('/estado', async (req, res) => {
  const [nProductos, nVentas, ventas] = await Promise.all([
    store.products.count(),
    store.sales.count(),
    store.sales.list()
  ]);
  let rango = null;
  if (ventas.length > 0) {
    const fechas = ventas.map((v) => new Date(v.fecha).getTime());
    rango = {
      desde: new Date(Math.min(...fechas)).toISOString(),
      hasta: new Date(Math.max(...fechas)).toISOString()
    };
  }
  res.json({ modo: store.modo, productos: nProductos, ventas: nVentas, rangoVentas: rango });
});

// Carga el catálogo de demostración y genera el historial simulado de
// ventas (12 meses con estacionalidad). Reemplaza los datos existentes.
router.post('/seed', async (req, res) => {
  const meses = Math.min(Math.max(Number(req.body?.meses) || 12, 6), 24);

  await store.sales.clear();
  await store.products.clear();

  const productos = await store.products.insertMany(CATALOGO.map((c) => c.producto));
  const ventas = generarVentasHistoricas(productos, meses);
  await store.sales.insertMany(ventas);

  res.status(201).json({
    mensaje: `Catálogo cargado y ${meses} meses de historial generados.`,
    productos: productos.length,
    ventas: ventas.length
  });
});

// Borra todos los datos (catálogo y ventas).
router.post('/reset', async (req, res) => {
  await store.sales.clear();
  await store.products.clear();
  res.json({ mensaje: 'Datos eliminados. El sistema quedó vacío.' });
});

module.exports = router;
