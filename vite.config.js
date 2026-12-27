import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// base: './' + hash routing means the build works at any GitHub Pages path
// (https://<user>.github.io/<repo>/) without extra config.
export default defineConfig({
  base: './',
  plugins: [vue()],
})
