import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  server: {
    port: 3000,
    open: true,
    host: true
  },
  build: {
    rollupOptions: {
      // Pages: the website, the admin panel, and order tracking
      input: {
        main: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin.html'),
        track: resolve(__dirname, 'tra-cuu-don.html'),
        returns: resolve(__dirname, 'doi-tra.html')
      }
    }
  }
});
