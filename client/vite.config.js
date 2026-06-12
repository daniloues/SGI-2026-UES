import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      // En desarrollo, las llamadas /api se redirigen al backend Express.
      '/api': 'http://localhost:5000'
    }
  }
});
