const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, trim: true },
    nombre: { type: String, required: true, trim: true },
    categoria: { type: String, required: true, trim: true },
    unidad: { type: String, default: 'unidad' },
    precioCosto: { type: Number, required: true, min: 0 },
    precioVenta: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    stockMinimo: { type: Number, required: true, min: 0, default: 5 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
