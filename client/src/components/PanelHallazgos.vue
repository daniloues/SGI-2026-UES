<script setup>
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

// Panel del Motor de Hallazgos: muestra las alertas y oportunidades que el
// sistema detectó automáticamente, ordenadas por prioridad y filtrables por
// severidad. Es el componente que "dirige la mirada" del gerente.
const props = defineProps({
  hallazgos: { type: Array, default: () => [] },
  conteo: { type: Object, default: () => ({ critico: 0, advertencia: 0, positivo: 0, info: 0 }) },
  // Cuántos mostrar antes del botón "ver todos" (0 = sin límite).
  limite: { type: Number, default: 6 },
  titulo: { type: String, default: 'Centro de decisiones' },
  subtitulo: { type: String, default: 'Hallazgos detectados automáticamente a partir de tus datos' }
});

const router = useRouter();
const filtro = ref('todos');
const expandido = ref(false);

const META = {
  critico: { texto: 'Críticos', color: '#dc2626', fondo: '#fef2f2', borde: '#fecaca' },
  advertencia: { texto: 'Atención', color: '#d97706', fondo: '#fffbeb', borde: '#fde68a' },
  positivo: { texto: 'Oportunidades', color: '#16a34a', fondo: '#f0fdf4', borde: '#bbf7d0' },
  info: { texto: 'Contexto', color: '#0ea5e9', fondo: '#f0f9ff', borde: '#bae6fd' }
};

const filtros = computed(() => {
  const base = [{ clave: 'todos', texto: 'Todos', color: '#475569', cantidad: props.hallazgos.length }];
  for (const sev of ['critico', 'advertencia', 'positivo', 'info']) {
    if (props.conteo[sev] > 0) base.push({ clave: sev, texto: META[sev].texto, color: META[sev].color, cantidad: props.conteo[sev] });
  }
  return base;
});

const filtrados = computed(() =>
  filtro.value === 'todos' ? props.hallazgos : props.hallazgos.filter((h) => h.severidad === filtro.value)
);

const visibles = computed(() =>
  props.limite > 0 && !expandido.value ? filtrados.value.slice(0, props.limite) : filtrados.value
);

function irAModulo(h) {
  router.push(h.modulo === 'ventas' ? '/ventas' : '/inventario');
}
</script>

<template>
  <div class="tarjeta panel-hallazgos">
    <div class="tarjeta-encabezado">
      <div>
        <h2 class="tarjeta-titulo"><i class="pi pi-compass"></i> {{ titulo }}</h2>
        <p class="tarjeta-nota">{{ subtitulo }}</p>
      </div>
      <div class="filtros">
        <button
          v-for="f in filtros"
          :key="f.clave"
          class="chip-filtro"
          :class="{ activo: filtro === f.clave }"
          :style="filtro === f.clave ? { background: f.color, borderColor: f.color, color: '#fff' } : { color: f.color, borderColor: 'transparent' }"
          @click="filtro = f.clave; expandido = false"
        >
          {{ f.texto }} <span class="chip-num">{{ f.cantidad }}</span>
        </button>
      </div>
    </div>

    <div v-if="filtrados.length === 0" class="sin-hallazgos">
      <i class="pi pi-check-circle"></i>
      <span>Sin hallazgos en esta categoría. La operación luce estable.</span>
    </div>

    <div v-else class="rejilla-hallazgos">
      <article
        v-for="h in visibles"
        :key="h.clave"
        class="hallazgo"
        :style="{ background: META[h.severidad].fondo, borderColor: META[h.severidad].borde }"
        @click="irAModulo(h)"
      >
        <div class="hallazgo-icono" :style="{ background: META[h.severidad].color }">
          <i class="pi" :class="h.icono"></i>
        </div>
        <div class="hallazgo-cuerpo">
          <div class="hallazgo-cabecera">
            <span class="hallazgo-titulo">{{ h.titulo }}</span>
            <span v-if="h.metrica" class="hallazgo-metrica" :style="{ color: META[h.severidad].color }">{{ h.metrica }}</span>
          </div>
          <p class="hallazgo-detalle">{{ h.detalle }}</p>
          <div class="hallazgo-pie">
            <span class="hallazgo-accion" :style="{ color: META[h.severidad].color }">
              <i class="pi pi-arrow-right" style="font-size: 0.65rem"></i> {{ h.accion }}
            </span>
            <span class="hallazgo-modulo">{{ h.modulo === 'ventas' ? 'Ventas' : 'Inventario' }}</span>
          </div>
        </div>
      </article>
    </div>

    <button
      v-if="limite > 0 && filtrados.length > limite"
      class="ver-todos"
      @click="expandido = !expandido"
    >
      {{ expandido ? 'Ver menos' : `Ver los ${filtrados.length} hallazgos` }}
      <i class="pi" :class="expandido ? 'pi-chevron-up' : 'pi-chevron-down'"></i>
    </button>
  </div>
</template>

<style scoped>
.panel-hallazgos {
  border-top: 3px solid var(--fd-acento);
}

.filtros {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.chip-filtro {
  border: 1px solid;
  background: #fff;
  border-radius: 999px;
  padding: 4px 12px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.chip-filtro:hover {
  filter: brightness(0.96);
}

.chip-num {
  background: rgba(0, 0, 0, 0.08);
  border-radius: 999px;
  padding: 0 7px;
  font-size: 0.72rem;
}

.chip-filtro.activo .chip-num {
  background: rgba(255, 255, 255, 0.25);
}

.rejilla-hallazgos {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
  gap: 12px;
}

.hallazgo {
  display: flex;
  gap: 12px;
  border: 1px solid;
  border-radius: 10px;
  padding: 13px 14px;
  cursor: pointer;
  transition: transform 0.12s, box-shadow 0.12s;
}

.hallazgo:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(15, 23, 42, 0.1);
}

.hallazgo-icono {
  width: 38px;
  height: 38px;
  border-radius: 9px;
  display: grid;
  place-items: center;
  color: #fff;
  font-size: 1rem;
  flex-shrink: 0;
}

.hallazgo-cuerpo {
  min-width: 0;
  flex: 1;
}

.hallazgo-cabecera {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.hallazgo-titulo {
  font-weight: 700;
  font-size: 0.88rem;
}

.hallazgo-metrica {
  font-weight: 750;
  font-size: 1rem;
  white-space: nowrap;
}

.hallazgo-detalle {
  margin: 4px 0 8px;
  font-size: 0.8rem;
  color: #475569;
  line-height: 1.4;
}

.hallazgo-pie {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.hallazgo-accion {
  font-size: 0.76rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.hallazgo-modulo {
  font-size: 0.68rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #94a3b8;
  background: rgba(148, 163, 184, 0.14);
  padding: 2px 8px;
  border-radius: 999px;
}

.sin-hallazgos {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #16a34a;
  font-size: 0.88rem;
  padding: 18px 4px;
}

.sin-hallazgos .pi {
  font-size: 1.3rem;
}

.ver-todos {
  margin-top: 14px;
  width: 100%;
  background: transparent;
  border: 1px dashed var(--fd-borde);
  border-radius: 8px;
  padding: 9px;
  color: var(--fd-texto-suave);
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.ver-todos:hover {
  background: #f8fafc;
  color: var(--fd-acento);
}
</style>
