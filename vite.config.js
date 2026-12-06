import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 8812 },
  // Each build gets its own image cache in public/sw.js, so a changed image shows at once.
  define: { __BUILD__: JSON.stringify(Date.now().toString(36)) },
});
