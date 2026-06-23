// Almacenamiento en memoria para el "modo demostración" (sin MongoDB).
// Implementa la misma interfaz que el driver de Mongoose, de modo que el
// resto de la aplicación no distingue entre ambos.
const { randomUUID } = require('crypto');

const data = { products: [], sales: [] };

function clone(doc) {
  return JSON.parse(JSON.stringify(doc));
}

function collection(name) {
  return {
    async list() {
      return clone(data[name]);
    },
    async get(id) {
      const doc = data[name].find((d) => d._id === id);
      return doc ? clone(doc) : null;
    },
    async create(payload) {
      const doc = { _id: randomUUID(), createdAt: new Date().toISOString(), ...clone(payload) };
      data[name].push(doc);
      return clone(doc);
    },
    async insertMany(payloads) {
      const docs = payloads.map((p) => ({
        _id: randomUUID(),
        createdAt: new Date().toISOString(),
        ...clone(p)
      }));
      data[name].push(...docs);
      return clone(docs);
    },
    async update(id, payload) {
      const doc = data[name].find((d) => d._id === id);
      if (!doc) return null;
      Object.assign(doc, clone(payload));
      return clone(doc);
    },
    async remove(id) {
      const idx = data[name].findIndex((d) => d._id === id);
      if (idx === -1) return false;
      data[name].splice(idx, 1);
      return true;
    },
    async clear() {
      data[name] = [];
    },
    async count() {
      return data[name].length;
    }
  };
}

module.exports = {
  modo: 'memoria',
  products: collection('products'),
  sales: collection('sales')
};
