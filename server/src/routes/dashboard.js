const { Router } = require('express');
const store = require('../store');
const { computeInventario } = require('../services/inventoryAnalytics');
const { computeVentas } = require('../services/salesAnalytics');
const { computeInsights } = require('../services/insightsEngine');

const router = Router();

// Motor de Hallazgos — alertas y oportunidades detectadas automáticamente.
// El parámetro opcional ?modulo=inventario|ventas filtra por área.
router.get('/hallazgos', async (req, res) => {
  const [productos, ventas] = await Promise.all([store.products.list(), store.sales.list()]);
  const resultado = computeInsights(productos, ventas);
  if (req.query.modulo) {
    const hallazgos = resultado.hallazgos.filter((h) => h.modulo === req.query.modulo);
    return res.json({ ...resultado, hallazgos, total: hallazgos.length });
  }
  res.json(resultado);
});

// Módulo A — Inteligencia de Inventario
router.get('/inventario', async (req, res) => {
  const [productos, ventas] = await Promise.all([store.products.list(), store.sales.list()]);
  res.json(computeInventario(productos, ventas));
});

// Módulo B — Análisis de Ventas
router.get('/ventas', async (req, res) => {
  const meses = Math.min(Math.max(Number(req.query.meses) || 12, 3), 24);
  const ventas = await store.sales.list();
  res.json(computeVentas(ventas, meses));
});

// Resumen ejecutivo para el panel general (combina ambos módulos).
router.get('/resumen', async (req, res) => {
  const [productos, ventas] = await Promise.all([store.products.list(), store.sales.list()]);
  const inv = computeInventario(productos, ventas);
  const ven = computeVentas(ventas, 12);
  const hallazgos = computeInsights(productos, ventas);

  res.json({
    hallazgos,
    ventas: {
      ventasMes: ven.kpis.ventasMes,
      variacionMensual: ven.kpis.variacionMensual,
      margenPromedioPct: ven.kpis.margenPromedioPct,
      ticketPromedio: ven.kpis.ticketPromedio,
      tendenciaMensual: ven.tendenciaMensual,
      topProductos: ven.topProductos.slice(0, 5)
    },
    inventario: {
      valorTotal: inv.kpis.valorTotal,
      valorInmovilizado: inv.kpis.valorInmovilizado,
      criticos: inv.kpis.criticos,
      bajos: inv.kpis.bajos,
      enBajaRotacion: inv.kpis.enBajaRotacion,
      distribucionCategoria: inv.distribucionCategoria,
      alertas: inv.productos
        .filter((p) => p.estado !== 'ok')
        .sort((a, b) => (a.estado === 'critico' ? -1 : 1))
        .slice(0, 6)
        .map((p) => ({ _id: p._id, nombre: p.nombre, stock: p.stock, stockMinimo: p.stockMinimo, unidad: p.unidad, estado: p.estado }))
    }
  });
});

module.exports = router;
