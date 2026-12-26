import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://robhanlon22.github.io',
  base: '/rsAirwindows',
  publicDir: './.cache/public',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
});
