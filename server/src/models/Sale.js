const mongoose = require('mongoose');

// Documento de venta desnormalizado: guarda nombre/categoría/precios del
// producto al momento de la venta, para que los históricos no cambien si
// el catálogo se edita después.
const saleSchema = new mongoose.Schema(
  {
    productoId: { type: String, required: true },
    nombreProducto: { type: String, required: true },
    categoria: { type: String, required: true },
    cantidad: { type: Number, required: true, min: 1 },
    precioUnitario: { type: Number, required: true, min: 0 },
    costoUnitario: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    fecha: { type: Date, required: true, default: Date.now }
  },
  { timestamps: true }
);

saleSchema.index({ fecha: -1 });

module.exports = mongoose.model('Sale', saleSchema);
