import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Three pages: index.html is the public homepage (home/), staff.html is patient files (staff/),
// app.html is booking, login and the older admin screens (src/).
// vercel.json sends every other address to app.html; this does the same while developing.
const appRoutes = (server) => {
  server.middlewares.use((req, _res, next) => {
    const path = req.url.split('?')[0];
    if (path !== '/' && !/\.\w+$/.test(path) && !/^\/(@|v1|health|src\/|home\/|node_modules)/.test(path)) req.url = /^\/staff(\/|$)/.test(path) ? '/staff.html' : '/app.html';
    next();
  });
};

export default defineConfig({
  plugins: [react(), { name: 'app-routes', configureServer: appRoutes, configurePreviewServer: appRoutes }],
  build: { rollupOptions: { input: ['index.html', 'app.html', 'staff.html'] } },
  server: {
    port: 5173,
    proxy: {
      // Proxy API calls to the backend during development.
      '/v1': 'http://localhost:4000',
      '/health': 'http://localhost:4000',
    },
  },
});
