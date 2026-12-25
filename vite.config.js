import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

function demoStaticRoutes() {
  return {
    name: 'demo-static-routes',
    closeBundle() {
      const distDir = path.resolve('dist');
      const indexHtml = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexHtml)) return;
      for (const slug of ['catpal', 'ecommerce', 'office']) {
        const dir = path.join(distDir, 'demo', slug);
        fs.mkdirSync(dir, { recursive: true });
        fs.copyFileSync(indexHtml, path.join(dir, 'index.html'));
      }
    },
  };
}

export default defineConfig({
  plugins: [demoStaticRoutes()],
  server: {
    port: 5173,
    host: true,
    watch: {
      ignored: ['**/public/music/**'],
    },
  },
  build: {
    target: 'es2020',
  },
});
