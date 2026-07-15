import { defineConfig } from 'astro/config';

export default defineConfig({
  outDir: './dist',
  publicDir: './public',
  srcDir: './src',
  output: 'static',
  build: {
    format: 'file',
  }
});
