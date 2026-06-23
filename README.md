# FerreDSS — Sistema de Apoyo a la Toma de Decisiones para Gestión de Ferretería

Aplicación web demostrativa tipo **DSS** (Decision Support System) orientada al sector ferretero,
que transforma datos operativos simulados en información estratégica para la gerencia.

> Proyecto académico — Ingeniería de Sistemas Informáticos, Universidad de El Salvador (2026).
> Es una aplicación de demostración: los datos son ficticios y varias decisiones de diseño
> (catálogo predefinido, generador de escenarios, usuario único) son intencionales para ese fin.

---

## Cómo ejecutar el proyecto

Requisitos: **Node.js 18+** (probado con Node 22). MongoDB es opcional.

```bash
# 1. Instalar dependencias de backend y frontend
npm run install:all

# 2. Compilar el frontend
npm run build

# 3. Iniciar el servidor (sirve API + frontend en http://localhost:5000)
npm start
```

Al abrir la aplicación, ir a **Simulación → "Cargar datos de demostración"** para generar el
catálogo y 12 meses de historial de ventas. También puede usarse el sistema vacío e ingresar
todo manualmente (productos y ventas) desde los formularios.

### Modo desarrollo (recarga en caliente)

```bash
# Terminal 1 — API Express en :5000
npm run dev:server

# Terminal 2 — Vite dev server en :5173 (proxy de /api hacia :5000)
npm run dev:client
```

### Persistencia (MongoDB opcional)

| Variable | Descripción |
|----------|-------------|
| `DB_URI` | Cadena de conexión a MongoDB (Atlas o local). **Si se omite o la conexión falla, el sistema arranca en modo demo con almacenamiento en memoria**, ideal para presentaciones sin conectividad. |
| `PORT`   | Puerto del servidor (por defecto `5000`; Heroku lo asigna automáticamente). |

Copiar `server/.env.example` a `server/.env` para configurarlas. La vista *Simulación* y la
barra lateral indican siempre qué persistencia está activa (`mongodb` o `memoria`).

---

## Módulos del sistema

### Motor de Hallazgos (Insights Engine) — el núcleo del DSS

Más allá de los gráficos, el sistema **analiza los datos y dirige la atención** de la gerencia
hacia dónde mirar. El *Centro de Decisiones* del panel (y los paneles de alertas en cada módulo)
muestran hallazgos detectados automáticamente, rankeados por prioridad y filtrables por severidad
(*críticos*, *atención*, *oportunidades*, *contexto*). Cada hallazgo se redacta con las **cifras
reales** calculadas a partir de los datos — sin texto pre-escrito ni IA — e incluye una acción
sugerida y un enlace al módulo correspondiente.

Detecciones que realiza (`server/src/services/insightsEngine.js`):

| Hallazgo | Lógica |
|----------|--------|
| **Quiebre de stock inminente** | Días de cobertura = stock ÷ velocidad de venta (30 días). < 7 días = crítico. |
| **Exceso de inventario** | Cobertura > 5 meses con capital relevante inmovilizado. |
| **Capital inmovilizado** | Sin ventas en 90+ días, con existencias valiosas. |
| **Producto en auge** | Unidades últimos 30 días vs. 30 días previos: crecimiento ≥ 30 %. |
| **Ventas en descenso** | Misma comparación: caída ≥ 35 %. |
| **Precio bajo costo** | `precioVenta < precioCosto` (cada venta genera pérdida). |
| **Alto volumen, margen bajo** | Top en unidades pero margen < 18 %: oportunidad de pricing. |
| **Producto estrella** | Mayor aporte de margen bruto en 30 días. |
| **Momentum de categoría** | Ingresos por rubro, 30 días vs. previos (±18 %). |
| **Proyección del mes** | Extrapola el ritmo actual y lo compara con el mes anterior. |

> Nota: el modelo de datos es de **una sola tienda**, por lo que el análisis "dónde mirar" se hace
> sobre *productos* y *categorías* (no sucursales). Agregar una dimensión de ubicación sería una
> extensión natural del esquema.

### A. Módulo de Inteligencia de Inventario (`/inventario`)

Decisiones que soporta:

- **Liquidación** — identifica productos de baja rotación (60+ días sin venta) y sugiere
  *Liquidar* o *Promocionar*, cuantificando el capital inmovilizado.
- **Reorden** — alerta visual de stock *Crítico* (≤ stock mínimo) y *Bajo* (≤ 150 % del mínimo).
- **Valor inmovilizado** — KPI del valor a costo del inventario sin movimiento.

Funcionalidades: catálogo con niveles de stock, alta de productos, reabastecimiento,
distribución del inventario por categoría (gráfico de dona), búsqueda y filtros.

### B. Módulo de Análisis de Ventas (`/ventas`)

Decisiones que soporta:

- **Tendencias estacionales** — gráfico de ingresos/margen mensual (6, 12 o 24 meses).
- **Productos "Estrella"** — ranking por aporte de margen bruto en los últimos 90 días.
- **Desempeño mensual y trimestral** — KPIs con variación contra el período anterior equivalente.

Funcionalidades: registro simulado de ventas (con descuento de stock y validación),
top 10 de más vendidos, ingresos por categoría y transacciones recientes.

### Panel General (`/`) y Simulación (`/simulacion`)

El panel general consolida los KPIs de ambos módulos. La vista de simulación implementa la
metodología del proyecto: **entrada** (inyección de datos ficticios) → **procesamiento**
(agrupación e indicadores en el backend) → **salida** (dashboards de decisión). El generador
usa una semilla fija, por lo que cada ejecución reproduce el mismo escenario, con
estacionalidad realista (construcción en época seca, fontanería en época lluviosa, pinturas
hacia fin de año) y casos provocados de stock crítico y baja rotación.

---

## Arquitectura y stack (MEVN)

```
SGI-2026-UES/
├── server/                  # Node.js + Express — API REST
│   └── src/
│       ├── index.js         # arranque, middleware, estáticos del frontend
│       ├── db.js            # conexión MongoDB con respaldo en memoria
│       ├── models/          # esquemas Mongoose (Product, Sale)
│       ├── store/           # fachada de persistencia (mongo | memoria)
│       ├── routes/          # productos, ventas, dashboard, simulación
│       ├── services/        # analítica de inventario, ventas y motor de hallazgos
│       └── seed/            # catálogo demo + generador de historial
├── client/                  # Vue 3 + Vite + PrimeVue + Chart.js
│   └── src/
│       ├── views/           # Panel, Inventario, Ventas, Simulación
│       ├── components/      # KpiCard, PanelHallazgos, EstadoVacio
│       └── api/             # cliente Axios de la API
├── Dockerfile               # imagen multi-etapa (build Vite → Express)
└── heroku.yml               # despliegue en Heroku Container Registry
```

### API REST (resumen)

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/salud` | Estado del servicio y modo de persistencia |
| GET/POST | `/api/productos` | Listar / crear productos |
| PATCH/DELETE | `/api/productos/:id` | Editar / eliminar producto |
| POST | `/api/productos/:id/reabastecer` | Ingresar unidades al stock |
| GET/POST | `/api/ventas` | Listar / registrar ventas (descuenta stock) |
| GET | `/api/dashboard/resumen` | KPIs consolidados del panel general |
| GET | `/api/dashboard/hallazgos` | Motor de Hallazgos (alertas y oportunidades); `?modulo=` filtra |
| GET | `/api/dashboard/inventario` | Analítica del módulo de inventario |
| GET | `/api/dashboard/ventas?meses=n` | Analítica del módulo de ventas |
| GET | `/api/simulacion/estado` | Conteos y rango del historial cargado |
| POST | `/api/simulacion/seed` | Generar escenario de demostración |
| POST | `/api/simulacion/reset` | Eliminar todos los datos |

---

## Despliegue (Docker + Heroku)

```bash
# Imagen local
docker build -t ferredss .
docker run -p 5000:5000 -e DB_URI="<cadena-atlas>" ferredss

# Heroku Container Registry
heroku create ferredss-ues
heroku config:set DB_URI="<cadena-atlas>"
heroku container:push web
heroku container:release web
```

---

## Propuesta técnica original

<details>
<summary>Ver propuesta aprobada</summary>

**Resumen** — Propósito: Desarrollar una aplicación web demostrativa tipo DSS orientada al
sector ferretero que transforme datos operativos simulados en información estratégica para la
gerencia.

**Alcance funcional** — El sistema se compone de dos módulos principales, cada uno orientado a
decisiones concretas que impactan la rentabilidad de la ferretería.

*A. Módulo de Inteligencia de Inventario*
- Decisiones que soporta: identificar productos de baja rotación para liquidación; detectar
  puntos de reorden para evitar quiebres de stock; analizar el valor del inventario inmovilizado.
- Funcionalidades: ingreso simulado de catálogo y niveles de stock; alertas visuales de stock
  crítico; visualización de distribución de inventario por categoría.

*B. Módulo de Análisis de Ventas*
- Decisiones que soporta: identificar tendencias estacionales; determinar productos con mayor
  margen ("Estrella"); evaluar desempeño de ventas mensual y trimestral.
- Funcionalidades: registro simulado de transacciones de venta; gráficos de tendencias
  temporales; rankings de productos más vendidos.

**Arquitectura y stack tecnológico** — Enfoque MEVN (MongoDB, Express, Vue, Node) para un
desarrollo ágil, escalable y con interfaz moderna. Frontend: Vue.js 3 con Vite y componentes
PrimeVue. Backend: Node.js con Express.js — API REST para recibir inputs simulados, procesar
datos y devolver JSON. Persistencia: MongoDB (Atlas) con Mongoose; la naturaleza NoSQL facilita
manejar atributos variables de productos y documentos de venta sin migraciones complejas.

**Metodología de simulación y flujo de datos** — Entrada: formularios para inyección manual de
datos ficticios (inventario inicial y ventas históricas). Procesamiento: backend que agrupa
datos y simula el paso del tiempo para generar históricos y escenarios. Salida: dashboards con
KPIs, alertas y gráficos que permiten simular decisiones reales.

**Despliegue e infraestructura** — Contenerización con Docker; despliegue en Heroku Container
Registry (`heroku container:push` / `heroku container:release`); MongoDB Atlas en la nube con
conexión segura mediante variable de entorno `DB_URI`.

</details>
