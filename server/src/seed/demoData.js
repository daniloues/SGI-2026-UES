// Datos de demostración (hardcodeados a propósito: es una app académica).
// Catálogo típico de ferretería salvadoreña con precios en USD.
//
// Cada entrada tiene el documento `producto` y un perfil `sim` que solo se
// usa para generar el historial de ventas simulado:
//   - pop:    unidades promedio vendidas por mes (popularidad base)
//   - perfil: curva estacional aplicada por categoría de demanda
//   - muerto: true => deja de venderse hace meses (inventario inmovilizado)

const CATALOGO = [
  // ─ Herramientas Manuales ─
  { producto: { sku: 'HM-001', nombre: 'Martillo de uña 16 oz', categoria: 'Herramientas Manuales', unidad: 'unidad', precioCosto: 4.5, precioVenta: 7.9, stock: 24, stockMinimo: 8 }, sim: { pop: 14, perfil: 'estable' } },
  { producto: { sku: 'HM-002', nombre: 'Juego de destornilladores (6 pzs)', categoria: 'Herramientas Manuales', unidad: 'juego', precioCosto: 6.0, precioVenta: 10.5, stock: 15, stockMinimo: 6 }, sim: { pop: 9, perfil: 'estable' } },
  { producto: { sku: 'HM-003', nombre: 'Cinta métrica 5 m', categoria: 'Herramientas Manuales', unidad: 'unidad', precioCosto: 1.8, precioVenta: 3.5, stock: 40, stockMinimo: 12 }, sim: { pop: 22, perfil: 'estable' } },
  { producto: { sku: 'HM-004', nombre: 'Alicate universal 8"', categoria: 'Herramientas Manuales', unidad: 'unidad', precioCosto: 3.2, precioVenta: 5.75, stock: 18, stockMinimo: 6 }, sim: { pop: 8, perfil: 'estable' } },
  { producto: { sku: 'HM-005', nombre: 'Serrucho profesional 20"', categoria: 'Herramientas Manuales', unidad: 'unidad', precioCosto: 5.5, precioVenta: 9.25, stock: 10, stockMinimo: 4 }, sim: { pop: 5, perfil: 'construccion' } },
  { producto: { sku: 'HM-006', nombre: 'Nivel de burbuja 24"', categoria: 'Herramientas Manuales', unidad: 'unidad', precioCosto: 6.8, precioVenta: 11.9, stock: 14, stockMinimo: 4 }, sim: { pop: 3, muerto: true } },

  // ─ Herramientas Eléctricas ─
  { producto: { sku: 'HE-001', nombre: 'Taladro percutor 1/2" 650 W', categoria: 'Herramientas Eléctricas', unidad: 'unidad', precioCosto: 32.0, precioVenta: 54.9, stock: 8, stockMinimo: 3 }, sim: { pop: 6, perfil: 'estable' } },
  { producto: { sku: 'HE-002', nombre: 'Esmeriladora angular 4 1/2"', categoria: 'Herramientas Eléctricas', unidad: 'unidad', precioCosto: 28.5, precioVenta: 47.5, stock: 2, stockMinimo: 3 }, sim: { pop: 5, perfil: 'construccion' } },
  { producto: { sku: 'HE-003', nombre: 'Sierra circular 7 1/4"', categoria: 'Herramientas Eléctricas', unidad: 'unidad', precioCosto: 48.0, precioVenta: 79.9, stock: 5, stockMinimo: 2 }, sim: { pop: 3, perfil: 'construccion' } },
  { producto: { sku: 'HE-004', nombre: 'Lijadora orbital 200 W', categoria: 'Herramientas Eléctricas', unidad: 'unidad', precioCosto: 24.0, precioVenta: 39.9, stock: 6, stockMinimo: 2 }, sim: { pop: 2, perfil: 'estable' } },
  { producto: { sku: 'HE-005', nombre: 'Pistola de calor 1800 W', categoria: 'Herramientas Eléctricas', unidad: 'unidad', precioCosto: 19.5, precioVenta: 33.5, stock: 9, stockMinimo: 2 }, sim: { pop: 2, muerto: true } },

  // ─ Tornillería y Fijaciones ─
  { producto: { sku: 'TF-001', nombre: 'Tornillo drywall 1" (caja 100)', categoria: 'Tornillería y Fijaciones', unidad: 'caja', precioCosto: 1.4, precioVenta: 2.6, stock: 60, stockMinimo: 20 }, sim: { pop: 35, perfil: 'estable' } },
  { producto: { sku: 'TF-002', nombre: 'Clavo de acero 2 1/2" (libra)', categoria: 'Tornillería y Fijaciones', unidad: 'libra', precioCosto: 0.65, precioVenta: 1.25, stock: 120, stockMinimo: 40 }, sim: { pop: 55, perfil: 'construccion' } },
  { producto: { sku: 'TF-003', nombre: 'Perno hexagonal 3/8" x 2"', categoria: 'Tornillería y Fijaciones', unidad: 'unidad', precioCosto: 0.18, precioVenta: 0.4, stock: 300, stockMinimo: 100 }, sim: { pop: 90, perfil: 'estable' } },
  { producto: { sku: 'TF-004', nombre: 'Tarugo plástico 1/4" (bolsa 50)', categoria: 'Tornillería y Fijaciones', unidad: 'bolsa', precioCosto: 0.9, precioVenta: 1.75, stock: 15, stockMinimo: 18 }, sim: { pop: 20, perfil: 'estable' } },

  // ─ Pinturas y Acabados ─
  { producto: { sku: 'PA-001', nombre: 'Pintura látex blanca (galón)', categoria: 'Pinturas y Acabados', unidad: 'galón', precioCosto: 12.5, precioVenta: 19.9, stock: 35, stockMinimo: 12 }, sim: { pop: 26, perfil: 'pinturas' } },
  { producto: { sku: 'PA-002', nombre: 'Esmalte anticorrosivo negro (galón)', categoria: 'Pinturas y Acabados', unidad: 'galón', precioCosto: 14.0, precioVenta: 22.5, stock: 12, stockMinimo: 6 }, sim: { pop: 8, perfil: 'pinturas' } },
  { producto: { sku: 'PA-003', nombre: 'Brocha de cerda 3"', categoria: 'Pinturas y Acabados', unidad: 'unidad', precioCosto: 1.1, precioVenta: 2.25, stock: 48, stockMinimo: 15 }, sim: { pop: 30, perfil: 'pinturas' } },
  { producto: { sku: 'PA-004', nombre: 'Rodillo 9" con bandeja', categoria: 'Pinturas y Acabados', unidad: 'juego', precioCosto: 2.4, precioVenta: 4.5, stock: 4, stockMinimo: 8 }, sim: { pop: 16, perfil: 'pinturas' } },
  { producto: { sku: 'PA-005', nombre: 'Thinner corriente (galón)', categoria: 'Pinturas y Acabados', unidad: 'galón', precioCosto: 4.8, precioVenta: 7.75, stock: 20, stockMinimo: 8 }, sim: { pop: 12, perfil: 'pinturas' } },
  { producto: { sku: 'PA-006', nombre: 'Sellador acrílico transparente', categoria: 'Pinturas y Acabados', unidad: 'galón', precioCosto: 9.5, precioVenta: 15.5, stock: 11, stockMinimo: 3 }, sim: { pop: 2, muerto: true } },

  // ─ Electricidad ─
  { producto: { sku: 'EL-001', nombre: 'Cable THHN #12 (metro)', categoria: 'Electricidad', unidad: 'metro', precioCosto: 0.45, precioVenta: 0.8, stock: 500, stockMinimo: 150 }, sim: { pop: 160, perfil: 'estable' } },
  { producto: { sku: 'EL-002', nombre: 'Tomacorriente doble polarizado', categoria: 'Electricidad', unidad: 'unidad', precioCosto: 1.6, precioVenta: 2.95, stock: 45, stockMinimo: 15 }, sim: { pop: 24, perfil: 'estable' } },
  { producto: { sku: 'EL-003', nombre: 'Interruptor sencillo', categoria: 'Electricidad', unidad: 'unidad', precioCosto: 1.3, precioVenta: 2.5, stock: 8, stockMinimo: 12 }, sim: { pop: 18, perfil: 'estable' } },
  { producto: { sku: 'EL-004', nombre: 'Foco LED 9 W luz blanca', categoria: 'Electricidad', unidad: 'unidad', precioCosto: 1.2, precioVenta: 2.4, stock: 80, stockMinimo: 25 }, sim: { pop: 48, perfil: 'diciembre' } },
  { producto: { sku: 'EL-005', nombre: 'Cinta aislante 3M 18 m', categoria: 'Electricidad', unidad: 'rollo', precioCosto: 0.85, precioVenta: 1.6, stock: 60, stockMinimo: 20 }, sim: { pop: 28, perfil: 'estable' } },
  { producto: { sku: 'EL-006', nombre: 'Extensión eléctrica 10 m', categoria: 'Electricidad', unidad: 'unidad', precioCosto: 5.2, precioVenta: 8.9, stock: 13, stockMinimo: 5 }, sim: { pop: 7, perfil: 'diciembre' } },

  // ─ Fontanería ─
  { producto: { sku: 'FO-001', nombre: 'Tubo PVC 1/2" x 6 m', categoria: 'Fontanería', unidad: 'unidad', precioCosto: 1.9, precioVenta: 3.4, stock: 70, stockMinimo: 25 }, sim: { pop: 32, perfil: 'lluvias' } },
  { producto: { sku: 'FO-002', nombre: 'Codo PVC 1/2" x 90°', categoria: 'Fontanería', unidad: 'unidad', precioCosto: 0.12, precioVenta: 0.3, stock: 250, stockMinimo: 80 }, sim: { pop: 75, perfil: 'lluvias' } },
  { producto: { sku: 'FO-003', nombre: 'Pegamento PVC 1/4 galón', categoria: 'Fontanería', unidad: 'bote', precioCosto: 3.6, precioVenta: 6.25, stock: 18, stockMinimo: 6 }, sim: { pop: 9, perfil: 'lluvias' } },
  { producto: { sku: 'FO-004', nombre: 'Llave de chorro 1/2" metálica', categoria: 'Fontanería', unidad: 'unidad', precioCosto: 2.8, precioVenta: 4.95, stock: 3, stockMinimo: 6 }, sim: { pop: 11, perfil: 'lluvias' } },
  { producto: { sku: 'FO-005', nombre: 'Cinta teflón 3/4"', categoria: 'Fontanería', unidad: 'rollo', precioCosto: 0.25, precioVenta: 0.6, stock: 90, stockMinimo: 30 }, sim: { pop: 40, perfil: 'lluvias' } },

  // ─ Construcción ─
  { producto: { sku: 'CO-001', nombre: 'Cemento gris 42.5 kg', categoria: 'Construcción', unidad: 'bolsa', precioCosto: 7.1, precioVenta: 8.95, stock: 90, stockMinimo: 30 }, sim: { pop: 60, perfil: 'construccion' } },
  { producto: { sku: 'CO-002', nombre: 'Hierro corrugado 3/8" x 6 m', categoria: 'Construcción', unidad: 'varilla', precioCosto: 3.9, precioVenta: 5.5, stock: 110, stockMinimo: 40 }, sim: { pop: 45, perfil: 'construccion' } },
  { producto: { sku: 'CO-003', nombre: 'Carretilla de construcción 4.5 ft³', categoria: 'Construcción', unidad: 'unidad', precioCosto: 38.0, precioVenta: 62.0, stock: 4, stockMinimo: 2 }, sim: { pop: 2, perfil: 'construccion' } },
  { producto: { sku: 'CO-004', nombre: 'Pala cuadrada con mango', categoria: 'Construcción', unidad: 'unidad', precioCosto: 6.5, precioVenta: 11.25, stock: 12, stockMinimo: 5 }, sim: { pop: 6, perfil: 'construccion' } },
  { producto: { sku: 'CO-005', nombre: 'Piocha con mango de madera', categoria: 'Construcción', unidad: 'unidad', precioCosto: 8.2, precioVenta: 13.9, stock: 7, stockMinimo: 2 }, sim: { pop: 2, muerto: true } }
];

// Factores estacionales por mes calendario (índice 0 = enero … 11 = diciembre).
// Modelan la realidad local: construcción sube en época seca (nov–abr),
// fontanería en época lluviosa (may–oct), pintura y electricidad hacia
// fin de año, y junio recibe un leve impulso por el Día del Padre.
const PERFILES = {
  estable:      [1.0, 1.0, 1.0, 1.0, 1.0, 1.15, 1.0, 1.0, 1.0, 1.0, 1.05, 1.2],
  construccion: [1.3, 1.35, 1.3, 1.15, 0.8, 0.7, 0.7, 0.75, 0.8, 0.9, 1.2, 1.35],
  lluvias:      [0.7, 0.7, 0.8, 0.9, 1.3, 1.45, 1.35, 1.4, 1.45, 1.3, 0.9, 0.8],
  pinturas:     [0.85, 0.8, 0.9, 1.0, 0.9, 0.9, 0.95, 0.9, 1.0, 1.2, 1.5, 1.8],
  diciembre:    [0.9, 0.85, 0.9, 0.9, 0.95, 1.0, 0.95, 0.95, 1.0, 1.1, 1.35, 1.9]
};

// Generador pseudoaleatorio con semilla fija: cada demo produce el mismo
// historial, lo que facilita explicar los resultados en la presentación.
function crearRandom(semilla) {
  let s = semilla;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

/**
 * Genera ventas históricas para los últimos `meses` meses (incluyendo el
 * mes en curso hasta la fecha actual), aplicando popularidad base,
 * estacionalidad y ruido aleatorio.
 *
 * @param {Array} productosInsertados productos ya guardados (con _id)
 * @returns {Array} documentos de venta listos para insertar
 */
function generarVentasHistoricas(productosInsertados, meses = 12) {
  const rand = crearRandom(20260612);
  const ventas = [];
  const hoy = new Date();

  const porSku = new Map(productosInsertados.map((p) => [p.sku, p]));

  for (const { producto, sim } of CATALOGO) {
    const guardado = porSku.get(producto.sku);
    if (!guardado) continue;

    for (let m = meses - 1; m >= 0; m--) {
      const mesRef = new Date(hoy.getFullYear(), hoy.getMonth() - m, 1);
      const esMesActual = m === 0;

      // Producto "muerto": vendió al inicio del historial y luego nada.
      // Así se generan casos reales de baja rotación / stock inmovilizado.
      if (sim.muerto && m < meses - 4) continue;

      const factor = PERFILES[sim.perfil || 'estable'][mesRef.getMonth()];
      const ruido = 0.75 + rand() * 0.5; // ±25 %
      let unidadesMes = Math.round(sim.pop * factor * ruido);
      if (esMesActual) {
        unidadesMes = Math.round(unidadesMes * (hoy.getDate() / 30));
      }
      if (unidadesMes <= 0) continue;

      // Repartir las unidades del mes en 1–6 transacciones.
      let restante = unidadesMes;
      const numVentas = Math.max(1, Math.min(6, Math.round(unidadesMes / 8) + 1));
      for (let v = 0; v < numVentas && restante > 0; v++) {
        const cantidad =
          v === numVentas - 1 ? restante : Math.max(1, Math.round(restante * (0.2 + rand() * 0.4)));
        restante -= cantidad;

        const ultimoDia = esMesActual
          ? hoy.getDate()
          : new Date(mesRef.getFullYear(), mesRef.getMonth() + 1, 0).getDate();
        const dia = 1 + Math.floor(rand() * ultimoDia);
        const fecha = new Date(mesRef.getFullYear(), mesRef.getMonth(), dia, 8 + Math.floor(rand() * 9), Math.floor(rand() * 60));

        ventas.push({
          productoId: String(guardado._id),
          nombreProducto: producto.nombre,
          categoria: producto.categoria,
          cantidad,
          precioUnitario: producto.precioVenta,
          costoUnitario: producto.precioCosto,
          total: Number((cantidad * producto.precioVenta).toFixed(2)),
          fecha
        });
      }
    }
  }

  ventas.sort((a, b) => a.fecha - b.fecha);
  return ventas;
}

module.exports = { CATALOGO, generarVentasHistoricas };
