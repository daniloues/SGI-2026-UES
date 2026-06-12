Propuesta Técnica — Sistema de Apoyo a la Toma de Decisiones (DSS) para Gestión de Ferretería

Resumen
Propósito: Desarrollar una aplicación web demostrativa tipo DSS orientada al sector ferretero que transforme datos operativos simulados en información estratégica para la gerencia.
Alcance funcional
Descripción general: El sistema se compone de dos módulos principales, cada uno orientado a decisiones concretas que impactan la rentabilidad de la ferretería.
A. Módulo de Inteligencia de Inventario
    • Decisiones que soporta:
        ◦ Identificar productos de baja rotación para liquidación.
        ◦ Detectar puntos de reorden para evitar quiebres de stock.
        ◦ Analizar el valor del inventario inmovilizado.
    • Funcionalidades:
        ◦ Ingreso simulado de catálogo y niveles de stock.
        ◦ Alertas visuales de stock crítico.
        ◦ Visualización de distribución de inventario por categoría.
B. Módulo de Análisis de Ventas
    • Decisiones que soporta:
        ◦ Identificar tendencias estacionales.
        ◦ Determinar productos con mayor margen (“Estrella”).
        ◦ Evaluar desempeño de ventas mensual y trimestral.
    • Funcionalidades:
        ◦ Registro simulado de transacciones de venta.
        ◦ Gráficos de tendencias temporales.
        ◦ Rankings de productos más vendidos.




Arquitectura y stack tecnológico
Enfoque: MEVN - MongoDB, Express, Vue, Node  para un desarrollo ágil, escalable y con interfaz moderna.
    • Frontend
        ◦ Framework: Vue.js 3 con Vite.
        ◦ UI: Vuetify o PrimeVue para componentes Material Design.
Backend
        ◦ Runtime: Node.js.
        ◦ Framework: Express.js — API REST para recibir inputs simulados, procesar datos y devolver JSON.
    • Persistencia
        ◦ Base de datos: MongoDB (MongoDB Atlas en la nube).
        ◦ Modelado: Mongoose.
        ◦ Justificación: La naturaleza NoSQL facilita manejar atributos variables de productos y documentos de venta sin migraciones complejas.
Metodología de simulación y flujo de datos
    • Entrada (Inputs): Formularios para inyección manual de datos ficticios (inventario inicial y ventas históricas).
    • Procesamiento: Backend que agrupa datos y simula el paso del tiempo para generar históricos y escenarios.
    • Salida (Outputs): Dashboards con KPIs, alertas y gráficos que permiten simular decisiones reales.
Despliegue e infraestructura
    • Contenerización: Construcción de imagen Docker de la aplicación.
    • Plataforma: Despliegue en Heroku Container Registry; ejecución en Dynos.
    • CI/CD: Despliegue mediante CLI de Heroku (heroku container:push y heroku container:release).
    • Base de datos en la nube: MongoDB Atlas; conexión segura mediante variable de entorno DB_URI.
