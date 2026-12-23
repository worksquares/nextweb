import { defineConfig } from 'astro/config';

// A static site: every page is a finished file, and no page needs a script to be read.
export default defineConfig({
  site: 'https://digisquares.com',
  trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory', inlineStylesheets: 'always' },
  compressHTML: true,
  devToolbar: { enabled: false },
  // Scripts stay files of their own: the page's security rules allow none inside it.
  vite: { build: { assetsInlineLimit: 0 } },
});
