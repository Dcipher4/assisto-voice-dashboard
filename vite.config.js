import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api/execute_workflow': {
        target: 'https://dev.assisto.tech',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/execute_workflow/, '/llm_api/execute_workflow'),
      },
    },
  },
});
