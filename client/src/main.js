import { createApp } from 'vue';
import PrimeVue from 'primevue/config';
import Aura from '@primeuix/themes/aura';
import ToastService from 'primevue/toastservice';
import ConfirmationService from 'primevue/confirmationservice';
import 'primeicons/primeicons.css';

import App from './App.vue';
import router from './router';
import './assets/styles.css';

const app = createApp(App);

app.use(router);
app.use(PrimeVue, {
  theme: {
    preset: Aura,
    options: {
      // La app usa siempre tema claro (sin modo oscuro automático).
      darkModeSelector: '.modo-oscuro-desactivado'
    }
  },
  locale: {
    accept: 'Aceptar',
    reject: 'Cancelar',
    today: 'Hoy',
    clear: 'Limpiar',
    emptyMessage: 'Sin resultados',
    emptySearchMessage: 'Sin coincidencias',
    dayNames: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
    dayNamesShort: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
    dayNamesMin: ['D', 'L', 'M', 'M', 'J', 'V', 'S'],
    monthNames: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
    monthNamesShort: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
    firstDayOfWeek: 0,
    dateFormat: 'dd/mm/yy'
  }
});
app.use(ToastService);
app.use(ConfirmationService);

app.mount('#app');
