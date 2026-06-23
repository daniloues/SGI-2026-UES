// Motor de Hallazgos (Insights Engine) — el corazón "DSS" del sistema.
//
// Analiza productos y ventas para detectar AUTOMÁTICAMENTE situaciones que
// merecen la atención de la gerencia, y las devuelve como una lista de
// hallazgos rankeados por prioridad. No usa texto pre-escrito ni IA: cada
// mensaje se arma con las cifras reales calculadas a partir de los datos.
//
// Tipos de severidad:
//   critico     — requiere acción inmediata (rojo)
//   advertencia — conviene revisar pronto (ámbar)
//   positivo    — oportunidad / buen desempeño a capitalizar (verde)
//   info        — contexto útil para la decisión (azul)

const DIA = 86400000;

// Umbrales del análisis (ajustables; hardcodeados a propósito en esta demo).
const U = {
  diasQuiebreCritico: 7, // días de cobertura para "quiebre inminente"
  diasQuiebreAlerta: 18, // días de cobertura para "reabastecer pronto"
  diasSobrestock: 150, // cobertura > a esto => exceso de inventario
  valorOcioMin: 40, // valor mínimo ($) para reportar capital ocioso
  baseTendencia: 4, // unidades mínimas en período previo para medir tendencia
  crecimientoAuge: 0.3, // +30% => producto en auge
  caidaAlerta: -0.35, // -35% => caída de ventas
  margenBajo: 18, // margen % por debajo del cual se alerta
  crecimientoCategoria: 0.18 // ±18% para momentum de categoría
};

const redondear = (n) => Number(n.toFixed(2));
const pct = (g) => Math.round(g * 100);
const dinero = (n) => '$' + (Math.abs(n) >= 1000 ? (n / 1000).toFixed(1) + 'k' : n.toFixed(n < 100 ? 2 : 0));

// Prioridad base por severidad; se le suma una magnitud para ordenar dentro
// de cada nivel (lo más grave/relevante primero).
const BASE = { critico: 1000, advertencia: 600, positivo: 450, info: 250 };

function computeInsights(productos, ventas) {
  const ahora = Date.now();
  const hoy = new Date();

  // ── Agregación por producto en ventanas de tiempo ──
  const porId = new Map();
  for (const p of productos) {
    const id = String(p._id);
    porId.set(id, {
      id,
      sku: p.sku,
      nombre: p.nombre,
      categoria: p.categoria,
      unidad: p.unidad || 'unidad',
      stock: p.stock,
      stockMinimo: p.stockMinimo,
      precioCosto: p.precioCosto,
      precioVenta: p.precioVenta,
      valorStock: redondear(p.stock * p.precioCosto),
      margenPct: p.precioVenta > 0 ? ((p.precioVenta - p.precioCosto) / p.precioVenta) * 100 : 0,
      u30: 0, // unidades vendidas en los últimos 30 días
      u3060: 0, // unidades vendidas entre 30 y 60 días atrás
      u90: 0, // unidades vendidas en los últimos 90 días
      ingresos30: 0,
      margen30: 0
    });
  }

  // ── Agregación por categoría (para momentum) y totales del mes ──
  const porCategoria = new Map();
  const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1).getTime();
  const inicioMesPrev = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1).getTime();
  let ventasMes = 0;
  let ventasMesPrevAcum = 0; // mes anterior, mismo día transcurrido (comparable)
  let ventasMesPrevTotal = 0; // mes anterior completo
  const corteComparable = new Date(hoy.getFullYear(), hoy.getMonth() - 1, hoy.getDate() + 1).getTime();

  for (const v of ventas) {
    const t = new Date(v.fecha).getTime();
    const edad = ahora - t;
    const prod = porId.get(String(v.productoId));
    const margenV = (v.precioUnitario - v.costoUnitario) * v.cantidad;

    if (prod) {
      if (edad <= 30 * DIA) {
        prod.u30 += v.cantidad;
        prod.ingresos30 += v.total;
        prod.margen30 += margenV;
      } else if (edad <= 60 * DIA) {
        prod.u3060 += v.cantidad;
      }
      if (edad <= 90 * DIA) prod.u90 += v.cantidad;
    }

    const cat = porCategoria.get(v.categoria) || { categoria: v.categoria, ingresos30: 0, ingresos3060: 0, ingresos90: 0 };
    if (edad <= 30 * DIA) cat.ingresos30 += v.total;
    else if (edad <= 60 * DIA) cat.ingresos3060 += v.total;
    if (edad <= 90 * DIA) cat.ingresos90 += v.total;
    porCategoria.set(v.categoria, cat);

    if (t >= inicioMes) ventasMes += v.total;
    if (t >= inicioMesPrev && t < inicioMes) {
      ventasMesPrevTotal += v.total;
      if (t < corteComparable) ventasMesPrevAcum += v.total;
    }
  }

  // Métricas derivadas por producto.
  const items = [...porId.values()].map((p) => {
    const tasaDiaria = p.u30 / 30;
    const diasCobertura = tasaDiaria > 0 ? p.stock / tasaDiaria : Infinity;
    // Tendencia: solo medible si hubo base suficiente en el período previo.
    const crecimiento = p.u3060 >= U.baseTendencia ? (p.u30 - p.u3060) / p.u3060 : null;
    return { ...p, tasaDiaria, diasCobertura, crecimiento };
  });

  const hallazgos = [];
  const agregar = (h) => hallazgos.push(h);

  // ─────────────────────────────────────────────────────────────
  // 1. INVENTARIO — Riesgo de quiebre de stock (cobertura baja + venta activa)
  // ─────────────────────────────────────────────────────────────
  items
    .filter((p) => p.tasaDiaria > 0 && p.diasCobertura <= U.diasQuiebreAlerta)
    .sort((a, b) => a.diasCobertura - b.diasCobertura)
    .slice(0, 4)
    .forEach((p) => {
      const dias = Math.max(1, Math.ceil(p.diasCobertura));
      const critico = p.diasCobertura <= U.diasQuiebreCritico;
      agregar({
        clave: 'quiebre-' + p.sku,
        modulo: 'inventario',
        severidad: critico ? 'critico' : 'advertencia',
        icono: 'pi-bolt',
        titulo: critico ? 'Quiebre de stock inminente' : 'Stock por agotarse',
        detalle: `"${p.nombre}" se agotará en ~${dias} día(s) al ritmo actual (${p.tasaDiaria.toFixed(1)}/día). Quedan ${p.stock} ${p.unidad}.`,
        metrica: `${dias} días`,
        accion: 'Reabastecer',
        productoId: p.id,
        prioridad: BASE[critico ? 'critico' : 'advertencia'] + (30 - dias)
      });
    });

  // ─────────────────────────────────────────────────────────────
  // 2. INVENTARIO — Capital ocioso (vende, pero cobertura excesiva)
  // ─────────────────────────────────────────────────────────────
  items
    .filter((p) => p.tasaDiaria > 0 && p.diasCobertura > U.diasSobrestock && p.valorStock >= U.valorOcioMin)
    .sort((a, b) => b.valorStock - a.valorStock)
    .slice(0, 3)
    .forEach((p) => {
      const meses = Math.round(p.diasCobertura / 30);
      agregar({
        clave: 'sobrestock-' + p.sku,
        modulo: 'inventario',
        severidad: 'advertencia',
        icono: 'pi-box',
        titulo: 'Exceso de inventario',
        detalle: `"${p.nombre}" tiene cobertura para ~${meses} meses (${p.stock} ${p.unidad}, ${dinero(p.valorStock)} en capital). Considere frenar compras o promover.`,
        metrica: `${meses} meses`,
        accion: 'Promover / pausar compra',
        productoId: p.id,
        prioridad: BASE.advertencia + Math.min(p.valorStock / 5, 80)
      });
    });

  // ─────────────────────────────────────────────────────────────
  // 3. INVENTARIO — Capital muerto (sin ventas en 90 días, con existencias)
  // ─────────────────────────────────────────────────────────────
  items
    .filter((p) => p.u90 === 0 && p.valorStock >= U.valorOcioMin)
    .sort((a, b) => b.valorStock - a.valorStock)
    .slice(0, 3)
    .forEach((p) => {
      agregar({
        clave: 'muerto-' + p.sku,
        modulo: 'inventario',
        severidad: 'advertencia',
        icono: 'pi-lock',
        titulo: 'Capital inmovilizado',
        detalle: `"${p.nombre}" no registra ventas en 90+ días y retiene ${dinero(p.valorStock)} (${p.stock} ${p.unidad}). Candidato a liquidación.`,
        metrica: dinero(p.valorStock),
        accion: 'Liquidar',
        productoId: p.id,
        prioridad: BASE.advertencia + Math.min(p.valorStock / 4, 90)
      });
    });

  // ─────────────────────────────────────────────────────────────
  // 4. VENTAS — Productos en auge (aceleración de ventas)
  // ─────────────────────────────────────────────────────────────
  items
    .filter((p) => p.crecimiento !== null && p.crecimiento >= U.crecimientoAuge && p.u30 >= 4)
    .sort((a, b) => b.crecimiento - a.crecimiento)
    .slice(0, 3)
    .forEach((p) => {
      agregar({
        clave: 'auge-' + p.sku,
        modulo: 'ventas',
        severidad: 'positivo',
        icono: 'pi-arrow-up-right',
        titulo: 'Producto en auge',
        detalle: `"${p.nombre}" vendió ${pct(p.crecimiento)}% más que el mes previo (${p.u3060} → ${p.u30} ${p.unidad}). Asegure abastecimiento y dele visibilidad.`,
        metrica: `+${pct(p.crecimiento)}%`,
        accion: 'Aprovechar demanda',
        productoId: p.id,
        prioridad: BASE.positivo + Math.min(pct(p.crecimiento), 120)
      });
    });

  // ─────────────────────────────────────────────────────────────
  // 5. VENTAS — Caída de ventas (desaceleración)
  // ─────────────────────────────────────────────────────────────
  items
    .filter((p) => p.crecimiento !== null && p.crecimiento <= U.caidaAlerta)
    .sort((a, b) => a.crecimiento - b.crecimiento)
    .slice(0, 3)
    .forEach((p) => {
      agregar({
        clave: 'caida-' + p.sku,
        modulo: 'ventas',
        severidad: 'advertencia',
        icono: 'pi-arrow-down-right',
        titulo: 'Ventas en descenso',
        detalle: `"${p.nombre}" cayó ${Math.abs(pct(p.crecimiento))}% respecto al mes previo (${p.u3060} → ${p.u30} ${p.unidad}). Revise precio, exhibición o competencia.`,
        metrica: `${pct(p.crecimiento)}%`,
        accion: 'Investigar causa',
        productoId: p.id,
        prioridad: BASE.advertencia + Math.min(Math.abs(pct(p.crecimiento)), 100)
      });
    });

  // ─────────────────────────────────────────────────────────────
  // 6. MARGEN — Precio de venta por debajo del costo (error de pricing)
  // ─────────────────────────────────────────────────────────────
  items
    .filter((p) => p.precioVenta < p.precioCosto)
    .forEach((p) => {
      agregar({
        clave: 'subcosto-' + p.sku,
        modulo: 'inventario',
        severidad: 'critico',
        icono: 'pi-exclamation-triangle',
        titulo: 'Precio por debajo del costo',
        detalle: `"${p.nombre}" se vende a ${dinero(p.precioVenta)} pero cuesta ${dinero(p.precioCosto)}: cada venta genera pérdida. Corrija el precio.`,
        metrica: `${pct((p.precioVenta - p.precioCosto) / p.precioCosto)}%`,
        accion: 'Corregir precio',
        productoId: p.id,
        prioridad: BASE.critico + 200
      });
    });

  // ─────────────────────────────────────────────────────────────
  // 7. MARGEN — Alto volumen pero margen delgado
  // ─────────────────────────────────────────────────────────────
  const ordenVolumen = [...items].sort((a, b) => b.u30 - a.u30);
  const umbralVolumen = ordenVolumen.length ? ordenVolumen[Math.min(4, ordenVolumen.length - 1)].u30 : 0;
  ordenVolumen
    .filter((p) => p.u30 >= Math.max(umbralVolumen, 6) && p.margenPct < U.margenBajo && p.precioVenta >= p.precioCosto)
    .slice(0, 2)
    .forEach((p) => {
      agregar({
        clave: 'margen-' + p.sku,
        modulo: 'ventas',
        severidad: 'advertencia',
        icono: 'pi-percentage',
        titulo: 'Alto volumen, margen bajo',
        detalle: `"${p.nombre}" es de los más vendidos (${p.u30} ${p.unidad}/mes) pero su margen es ${p.margenPct.toFixed(1)}%. Un ajuste leve de precio rendiría mucho.`,
        metrica: `${p.margenPct.toFixed(1)}%`,
        accion: 'Revisar precio',
        productoId: p.id,
        prioridad: BASE.advertencia + (U.margenBajo - p.margenPct) * 3
      });
    });

  // ─────────────────────────────────────────────────────────────
  // 8. VENTAS — Producto estrella (mayor aporte de utilidad)
  // ─────────────────────────────────────────────────────────────
  const estrella = [...items].filter((p) => p.margen30 > 0).sort((a, b) => b.margen30 - a.margen30)[0];
  if (estrella) {
    agregar({
      clave: 'estrella-' + estrella.sku,
      modulo: 'ventas',
      severidad: 'positivo',
      icono: 'pi-star-fill',
      titulo: 'Producto estrella del mes',
      detalle: `"${estrella.nombre}" es tu mayor generador de utilidad: ${dinero(redondear(estrella.margen30))} de margen en 30 días. Protege su stock y posición.`,
      metrica: dinero(redondear(estrella.margen30)),
      accion: 'Mantener disponible',
      productoId: estrella.id,
      prioridad: BASE.positivo + 100
    });
  }

  // ─────────────────────────────────────────────────────────────
  // 9. CATEGORÍA — Momentum (crecimiento / declive del rubro)
  // ─────────────────────────────────────────────────────────────
  const cats = [...porCategoria.values()]
    .map((c) => ({
      ...c,
      crecimiento: c.ingresos3060 >= 50 ? (c.ingresos30 - c.ingresos3060) / c.ingresos3060 : null
    }))
    .filter((c) => c.crecimiento !== null);

  const catUp = [...cats].sort((a, b) => b.crecimiento - a.crecimiento)[0];
  if (catUp && catUp.crecimiento >= U.crecimientoCategoria) {
    agregar({
      clave: 'cat-up-' + catUp.categoria,
      modulo: 'ventas',
      severidad: 'positivo',
      icono: 'pi-chart-line',
      titulo: 'Categoría en crecimiento',
      detalle: `El rubro "${catUp.categoria}" creció ${pct(catUp.crecimiento)}% mes a mes (${dinero(redondear(catUp.ingresos3060))} → ${dinero(redondear(catUp.ingresos30))}). Buen momento para ampliar surtido.`,
      metrica: `+${pct(catUp.crecimiento)}%`,
      accion: 'Ampliar surtido',
      prioridad: BASE.positivo + Math.min(pct(catUp.crecimiento), 90)
    });
  }

  const catDown = [...cats].sort((a, b) => a.crecimiento - b.crecimiento)[0];
  if (catDown && catDown.crecimiento <= -U.crecimientoCategoria) {
    agregar({
      clave: 'cat-down-' + catDown.categoria,
      modulo: 'ventas',
      severidad: 'advertencia',
      icono: 'pi-chart-line',
      titulo: 'Categoría en declive',
      detalle: `El rubro "${catDown.categoria}" bajó ${Math.abs(pct(catDown.crecimiento))}% mes a mes (${dinero(redondear(catDown.ingresos3060))} → ${dinero(redondear(catDown.ingresos30))}). Revise estacionalidad o desplazamiento de demanda.`,
      metrica: `${pct(catDown.crecimiento)}%`,
      accion: 'Analizar rubro',
      prioridad: BASE.advertencia + Math.min(Math.abs(pct(catDown.crecimiento)), 90)
    });
  }

  // ─────────────────────────────────────────────────────────────
  // 10. GLOBAL — Proyección del mes en curso vs mes anterior
  // ─────────────────────────────────────────────────────────────
  const diaMes = hoy.getDate();
  const diasDelMes = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate();
  if (ventasMesPrevTotal > 0 && diaMes >= 3) {
    const proyeccion = (ventasMes / diaMes) * diasDelMes;
    const variacion = (proyeccion - ventasMesPrevTotal) / ventasMesPrevTotal;
    const vaSubiendo = variacion >= 0.05;
    const vaBajando = variacion <= -0.1;
    agregar({
      clave: 'proyeccion-mes',
      modulo: 'ventas',
      severidad: vaSubiendo ? 'positivo' : vaBajando ? 'advertencia' : 'info',
      icono: 'pi-calendar',
      titulo: vaSubiendo ? 'Mes proyectado al alza' : vaBajando ? 'Mes proyectado a la baja' : 'Ritmo del mes en curso',
      detalle: `Al ritmo actual, el mes cerraría en ~${dinero(redondear(proyeccion))} vs ${dinero(redondear(ventasMesPrevTotal))} del mes anterior (${pct(variacion) >= 0 ? '+' : ''}${pct(variacion)}%). Llevas ${dinero(redondear(ventasMes))} en ${diaMes} días.`,
      metrica: `${pct(variacion) >= 0 ? '+' : ''}${pct(variacion)}%`,
      accion: vaBajando ? 'Impulsar ventas' : 'Sostener ritmo',
      prioridad: (vaSubiendo ? BASE.positivo : vaBajando ? BASE.advertencia : BASE.info) + 40
    });
  }

  hallazgos.sort((a, b) => b.prioridad - a.prioridad);

  const conteo = { critico: 0, advertencia: 0, positivo: 0, info: 0 };
  for (const h of hallazgos) conteo[h.severidad]++;

  return { hallazgos, conteo, total: hallazgos.length };
}

module.exports = { computeInsights };
