const { Router } = require('express');
const store = require('../store');
const { estadoStock } = require('../services/inventoryAnalytics');

const router = Router();

router.get('/', async (req, res) => {
  const productos = await store.products.list();
  res.json(productos.map((p) => ({ ...p, estado: estadoStock(p) })));
});

router.post('/', async (req, res) => {
  const { sku, nombre, categoria, unidad, precioCosto, precioVenta, stock, stockMinimo } = req.body;
  if (!nombre || !categoria || precioCosto == null || precioVenta == null) {
    return res.status(400).json({ error: 'nombre, categoria, precioCosto y precioVenta son obligatorios.' });
  }
  if (Number(precioCosto) < 0 || Number(precioVenta) < 0 || Number(stock) < 0) {
    return res.status(400).json({ error: 'Los valores numéricos no pueden ser negativos.' });
  }
  const producto = await store.products.create({
    sku: sku || `GEN-${Date.now().toString().slice(-6)}`,
    nombre,
    categoria,
    unidad: unidad || 'unidad',
    precioCosto: Number(precioCosto),
    precioVenta: Number(precioVenta),
    stock: Number(stock) || 0,
    stockMinimo: Number(stockMinimo) || 5
  });
  res.status(201).json(producto);
});

router.patch('/:id', async (req, res) => {
  const permitidos = ['nombre', 'categoria', 'unidad', 'precioCosto', 'precioVenta', 'stock', 'stockMinimo'];
  const cambios = {};
  for (const campo of permitidos) {
    if (req.body[campo] !== undefined) cambios[campo] = req.body[campo];
  }
  const producto = await store.products.update(req.params.id, cambios);
  if (!producto) return res.status(404).json({ error: 'Producto no encontrado.' });
  res.json(producto);
});

// Reabastecimiento rápido: suma unidades al stock actual.
router.post('/:id/reabastecer', async (req, res) => {
  const cantidad = Number(req.body.cantidad);
  if (!cantidad || cantidad <= 0) {
    return res.status(400).json({ error: 'La cantidad a reabastecer debe ser mayor que cero.' });
  }
  const producto = await store.products.get(req.params.id);
  if (!producto) return res.status(404).json({ error: 'Producto no encontrado.' });
  const actualizado = await store.products.update(req.params.id, { stock: producto.stock + cantidad });
  res.json(actualizado);
});

router.delete('/:id', async (req, res) => {
  const ok = await store.products.remove(req.params.id);
  if (!ok) return res.status(404).json({ error: 'Producto no encontrado.' });
  res.status(204).end();
});

module.exports = router;
