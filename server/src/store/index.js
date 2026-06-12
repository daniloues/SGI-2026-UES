// Fachada de almacenamiento. Por defecto opera en memoria (modo demo);
// si la conexión a MongoDB tiene éxito al arrancar, se cambia al driver
// de Mongoose. Las rutas y servicios solo dependen de esta fachada.
const memory = require('./memory');
const mongo = require('./mongo');

let driver = memory;

module.exports = {
  useMongo() {
    driver = mongo;
  },
  get modo() {
    return driver.modo;
  },
  get products() {
    return driver.products;
  },
  get sales() {
    return driver.sales;
  }
};
