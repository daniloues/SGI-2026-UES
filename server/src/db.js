const mongoose = require('mongoose');
const store = require('./store');

// Intenta conectar a MongoDB (Atlas o local) usando DB_URI. Si la variable
// no existe o la conexión falla, la aplicación continúa en modo demo con
// almacenamiento en memoria — útil para presentaciones sin conectividad.
async function connectDB() {
  const uri = process.env.DB_URI;

  if (!uri) {
    console.log('[db] DB_URI no definida — usando almacenamiento en memoria (modo demo).');
    return store.modo;
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 6000 });
    store.useMongo();
    console.log('[db] Conectado a MongoDB.');
  } catch (err) {
    console.warn(`[db] No se pudo conectar a MongoDB (${err.message}).`);
    console.warn('[db] Continuando en modo demo con almacenamiento en memoria.');
  }
  return store.modo;
}

module.exports = { connectDB };
