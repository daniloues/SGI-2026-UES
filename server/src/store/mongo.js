// Driver de persistencia sobre MongoDB usando los modelos de Mongoose.
const Product = require('../models/Product');
const Sale = require('../models/Sale');

function wrap(Model) {
  return {
    async list() {
      return Model.find().sort({ createdAt: 1 }).lean();
    },
    async get(id) {
      return Model.findById(id).lean();
    },
    async create(payload) {
      const doc = await Model.create(payload);
      return doc.toObject();
    },
    async insertMany(payloads) {
      const docs = await Model.insertMany(payloads);
      return docs.map((d) => d.toObject());
    },
    async update(id, payload) {
      return Model.findByIdAndUpdate(id, payload, { new: true, runValidators: true }).lean();
    },
    async remove(id) {
      const res = await Model.findByIdAndDelete(id);
      return Boolean(res);
    },
    async clear() {
      await Model.deleteMany({});
    },
    async count() {
      return Model.countDocuments();
    }
  };
}

module.exports = {
  modo: 'mongodb',
  products: wrap(Product),
  sales: wrap(Sale)
};
