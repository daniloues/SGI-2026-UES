require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');

const { connectDB } = require('./db');
const store = require('./store');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/productos', require('./routes/productos'));
app.use('/api/ventas', require('./routes/ventas'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/simulacion', require('./routes/simulacion'));

app.get('/api/salud', (req, res) => {
  res.json({ ok: true, modo: store.modo, version: '1.0.0' });
});

// En producción, Express sirve el frontend compilado (client/dist).
const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Manejo centralizado de errores.
app.use((err, req, res, next) => {
  console.error('[error]', err.message);
  res.status(500).json({ error: 'Error interno del servidor.' });
});

const PORT = process.env.PORT || 5000;

connectDB().then((modo) => {
  app.listen(PORT, () => {
    console.log(`[server] FerreDSS API escuchando en puerto ${PORT} (persistencia: ${modo}).`);
  });
});
