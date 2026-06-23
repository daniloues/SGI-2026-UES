// Módulo A — Inteligencia de Inventario.
// Funciones puras: reciben los datos crudos y devuelven la información
// estratégica que consume el dashboard (KPIs, alertas, baja rotación).

const DIAS_BAJA_ROTACION = 60;   // sin ventas en este lapso => baja rotación
const DIAS_LIQUIDACION = 90;     // sin ventas en este lapso => sugerir liquidación
const VENTANA_ROTACION = 90;     // ventana (días) para medir unidades vendidas

function estadoStock(producto) {
  if (producto.stock <= producto.stockMinimo) return 'critico';
  if (producto.stock <= producto.stockMinimo * 1.5) return 'bajo';
  return 'ok';
}

function diasDesde(fecha) {
  return Math.floor((Date.now() - new Date(fecha).getTime()) / 86400000);
}

function computeInventario(productos, ventas) {
  const ahora = Date.now();
  const ventanaMs = VENTANA_ROTACION * 86400000;

  // Última venta y unidades vendidas en la ventana de rotación, por producto.
  const ultimaVenta = new Map();
  const unidadesVentana = new Map();
  for (const v of ventas) {
    const fecha = new Date(v.fecha).getTime();
    const previa = ultimaVenta.get(v.productoId);
    if (!previa || fecha > previa) ultimaVenta.set(v.productoId, fecha);
    if (ahora - fecha <= ventanaMs) {
      unidadesVentana.set(v.productoId, (unidadesVentana.get(v.productoId) || 0) + v.cantidad);
    }
  }

  const items = productos.map((p) => {
    const id = String(p._id);
    const ult = ultimaVenta.get(id) || null;
    return {
      ...p,
      estado: estadoStock(p),
      valorInventario: Number((p.stock * p.precioCosto).toFixed(2)),
      margenPct: p.precioVenta > 0 ? Number((((p.precioVenta - p.precioCosto) / p.precioVenta) * 100).toFixed(1)) : 0,
      ultimaVenta: ult ? new Date(ult).toISOString() : null,
      diasSinVenta: ult ? diasDesde(ult) : null,
      unidadesVendidas90d: unidadesVentana.get(id) || 0
    };
  });

  // Baja rotación: nunca se vendió o lleva DIAS_BAJA_ROTACION+ sin venderse.
  const bajaRotacion = items
    .filter((p) => p.diasSinVenta === null || p.diasSinVenta >= DIAS_BAJA_ROTACION)
    .map((p) => ({
      _id: p._id,
      sku: p.sku,
      nombre: p.nombre,
      categoria: p.categoria,
      stock: p.stock,
      diasSinVenta: p.diasSinVenta,
      unidadesVendidas90d: p.unidadesVendidas90d,
      valorInmovilizado: p.valorInventario,
      sugerencia:
        p.diasSinVenta === null || p.diasSinVenta >= DIAS_LIQUIDACION
          ? 'Liquidar'
          : 'Promocionar'
    }))
    .sort((a, b) => b.valorInmovilizado - a.valorInmovilizado);

  const distribucionMap = new Map();
  for (const p of items) {
    const acc = distribucionMap.get(p.categoria) || { categoria: p.categoria, valor: 0, unidades: 0, productos: 0 };
    acc.valor += p.valorInventario;
    acc.unidades += p.stock;
    acc.productos += 1;
    distribucionMap.set(p.categoria, acc);
  }
  const distribucionCategoria = [...distribucionMap.values()]
    .map((d) => ({ ...d, valor: Number(d.valor.toFixed(2)) }))
    .sort((a, b) => b.valor - a.valor);

  const valorTotal = items.reduce((s, p) => s + p.valorInventario, 0);
  const valorInmovilizado = bajaRotacion.reduce((s, p) => s + p.valorInmovilizado, 0);

  return {
    kpis: {
      valorTotal: Number(valorTotal.toFixed(2)),
      valorInmovilizado: Number(valorInmovilizado.toFixed(2)),
      pctInmovilizado: valorTotal > 0 ? Number(((valorInmovilizado / valorTotal) * 100).toFixed(1)) : 0,
      totalSkus: items.length,
      unidadesTotales: items.reduce((s, p) => s + p.stock, 0),
      criticos: items.filter((p) => p.estado === 'critico').length,
      bajos: items.filter((p) => p.estado === 'bajo').length,
      enBajaRotacion: bajaRotacion.length
    },
    productos: items,
    distribucionCategoria,
    bajaRotacion
  };
}

module.exports = { computeInventario, estadoStock };
