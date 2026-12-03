import { existsSync } from 'node:fs';
import { defineConfig } from 'astro/config';

if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  site: process.env.SITE_URL || undefined,
  output: 'static',
  trailingSlash: 'always',
  vite: { worker: { format: 'es' } },
});
