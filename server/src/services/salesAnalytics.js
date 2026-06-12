// Módulo B — Análisis de Ventas.
// Tendencias temporales, desempeño mensual/trimestral, ranking de más
// vendidos y productos "Estrella" (mayor aporte de margen).

const MESES_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const VENTANA_RANKING = 90; // días usados para rankings y estrellas

function claveMes(fecha) {
  const d = new Date(fecha);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function etiquetaMes(clave) {
  const [anio, mes] = clave.split('-').map(Number);
  return `${MESES_ES[mes - 1]} ${anio}`;
}

function redondear(n) {
  return Number(n.toFixed(2));
}

function computeVentas(ventas, meses = 12) {
  const hoy = new Date();

  // ── Tendencia mensual (últimos `meses` meses, incluye mes en curso) ──
  const claves = [];
  for (let m = meses - 1; m >= 0; m--) {
    claves.push(claveMes(new Date(hoy.getFullYear(), hoy.getMonth() - m, 1)));
  }
  const porMes = new Map(claves.map((c) => [c, { mes: c, etiqueta: etiquetaMes(c), total: 0, unidades: 0, margen: 0, transacciones: 0 }]));

  for (const v of ventas) {
    const clave = claveMes(v.fecha);
    const acc = porMes.get(clave);
    if (!acc) continue;
    acc.total += v.total;
    acc.unidades += v.cantidad;
    acc.margen += (v.precioUnitario - v.costoUnitario) * v.cantidad;
    acc.transacciones += 1;
  }
  const tendenciaMensual = claves.map((c) => {
    const m = porMes.get(c);
    return { ...m, total: redondear(m.total), margen: redondear(m.margen) };
  });

  // ── KPIs de desempeño ──
  const sumaRango = (desde, hasta) =>
    ventas.reduce((s, v) => {
      const f = new Date(v.fecha);
      return f >= desde && f < hasta ? s + v.total : s;
    }, 0);

  // Mes en curso comparado contra el mismo período (mismos días
  // transcurridos) del mes anterior, para que la variación sea justa.
  const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  const inicioMesAnterior = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
  const mismoDiaMesAnterior = new Date(hoy.getFullYear(), hoy.getMonth() - 1, hoy.getDate() + 1);
  const ventasMes = sumaRango(inicioMes, new Date(hoy.getFullYear(), hoy.getMonth() + 1, 1));
  const ventasMesAnterior = sumaRango(inicioMesAnterior, mismoDiaMesAnterior);

  // Trimestre móvil: últimos 90 días contra los 90 días anteriores.
  const inicioTrimestre = new Date(Date.now() - 90 * 86400000);
  const inicioTrimestreAnterior = new Date(Date.now() - 180 * 86400000);
  const ventasTrimestre = sumaRango(inicioTrimestre, new Date());
  const ventasTrimestreAnterior = sumaRango(inicioTrimestreAnterior, inicioTrimestre);

  const variacion = (actual, anterior) =>
    anterior > 0 ? Number((((actual - anterior) / anterior) * 100).toFixed(1)) : null;

  // ── Ranking y estrellas sobre la ventana reciente ──
  const desdeVentana = new Date(Date.now() - VENTANA_RANKING * 86400000);
  const porProducto = new Map();
  let ingresosVentana = 0;
  let margenVentana = 0;
  let transaccionesVentana = 0;

  for (const v of ventas) {
    if (new Date(v.fecha) < desdeVentana) continue;
    transaccionesVentana += 1;
    ingresosVentana += v.total;
    margenVentana += (v.precioUnitario - v.costoUnitario) * v.cantidad;

    const acc = porProducto.get(v.productoId) || {
      productoId: v.productoId,
      nombre: v.nombreProducto,
      categoria: v.categoria,
      unidades: 0,
      ingresos: 0,
      margenTotal: 0
    };
    acc.unidades += v.cantidad;
    acc.ingresos += v.total;
    acc.margenTotal += (v.precioUnitario - v.costoUnitario) * v.cantidad;
    porProducto.set(v.productoId, acc);
  }

  const agregados = [...porProducto.values()].map((p) => ({
    ...p,
    ingresos: redondear(p.ingresos),
    margenTotal: redondear(p.margenTotal),
    margenPct: p.ingresos > 0 ? Number(((p.margenTotal / p.ingresos) * 100).toFixed(1)) : 0
  }));

  const topProductos = [...agregados].sort((a, b) => b.unidades - a.unidades).slice(0, 10);
  // "Estrella": mayor aporte absoluto de margen en la ventana reciente.
  const estrellas = [...agregados].sort((a, b) => b.margenTotal - a.margenTotal).slice(0, 5);

  const ventasPorCategoria = [...agregados
    .reduce((map, p) => {
      map.set(p.categoria, (map.get(p.categoria) || 0) + p.ingresos);
      return map;
    }, new Map())]
    .map(([categoria, total]) => ({ categoria, total: redondear(total) }))
    .sort((a, b) => b.total - a.total);

  const recientes = [...ventas]
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
    .slice(0, 15);

  return {
    kpis: {
      ventasMes: redondear(ventasMes),
      ventasMesAnterior: redondear(ventasMesAnterior),
      variacionMensual: variacion(ventasMes, ventasMesAnterior),
      ventasTrimestre: redondear(ventasTrimestre),
      ventasTrimestreAnterior: redondear(ventasTrimestreAnterior),
      variacionTrimestral: variacion(ventasTrimestre, ventasTrimestreAnterior),
      ticketPromedio: transaccionesVentana > 0 ? redondear(ingresosVentana / transaccionesVentana) : 0,
      margenPromedioPct: ingresosVentana > 0 ? Number(((margenVentana / ingresosVentana) * 100).toFixed(1)) : 0,
      transacciones90d: transaccionesVentana
    },
    tendenciaMensual,
    topProductos,
    estrellas,
    ventasPorCategoria,
    recientes
  };
}

module.exports = { computeVentas };
