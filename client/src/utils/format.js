// Utilidades de formato (El Salvador usa USD).
const fmtMoneda = new Intl.NumberFormat('es-SV', { style: 'currency', currency: 'USD' });
const fmtNumero = new Intl.NumberFormat('es-SV');

export function moneda(valor) {
  return fmtMoneda.format(valor ?? 0);
}

export function numero(valor) {
  return fmtNumero.format(valor ?? 0);
}

export function fechaCorta(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('es-SV', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function fechaHora(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-SV', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// Paleta compartida por todos los gráficos del sistema.
export const PALETA = ['#f97316', '#0ea5e9', '#22c55e', '#eab308', '#8b5cf6', '#ec4899', '#14b8a6', '#64748b'];

export const ETIQUETA_ESTADO = {
  critico: { texto: 'Crítico', severidad: 'danger' },
  bajo: { texto: 'Bajo', severidad: 'warn' },
  ok: { texto: 'Normal', severidad: 'success' }
};
