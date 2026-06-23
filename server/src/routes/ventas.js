const { Router } = require('express');
const store = require('../store');

const router = Router();

router.get('/', async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 500);
  const ventas = await store.sales.list();
  ventas.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  res.json(ventas.slice(0, limit));
});

// Registro simulado de una transacción de venta. Descuenta stock del
// producto y congela precios/costos al momento de la operación.
router.post('/', async (req, res) => {
  const { productoId, cantidad, fecha } = req.body;
  const cant = Number(cantidad);

  if (!productoId || !cant || cant <= 0) {
    return res.status(400).json({ error: 'productoId y una cantidad mayor que cero son obligatorios.' });
  }

  const producto = await store.products.get(productoId);
  if (!producto) return res.status(404).json({ error: 'Producto no encontrado.' });
  if (producto.stock < cant) {
    return res.status(400).json({
      error: `Stock insuficiente: hay ${producto.stock} ${producto.unidad}(s) de "${producto.nombre}".`
    });
  }

  const venta = await store.sales.create({
    productoId: String(producto._id),
    nombreProducto: producto.nombre,
    categoria: producto.categoria,
    cantidad: cant,
    precioUnitario: producto.precioVenta,
    costoUnitario: producto.precioCosto,
    total: Number((cant * producto.precioVenta).toFixed(2)),
    fecha: fecha ? new Date(fecha) : new Date()
  });

  const productoActualizado = await store.products.update(productoId, {
    stock: producto.stock - cant
  });

  res.status(201).json({ venta, producto: productoActualizado });
});

module.exports = router;
