import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const isSingleFile = process.env.SINGLE_FILE === '1';

export default defineConfig({
  base: './',
  plugins: isSingleFile ? [viteSingleFile()] : [],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: isSingleFile ? 100_000_000 : 4096,
  },
});
