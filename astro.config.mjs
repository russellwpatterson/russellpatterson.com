import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://russellpatterson.com',
  trailingSlash: 'always',
  markdown: {
    shikiConfig: {
      // Light colours are inline; global.css switches to the dark set.
      themes: { light: 'github-light', dark: 'github-dark' },
    },
  },
});
