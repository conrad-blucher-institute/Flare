import { fileURLToPath, URL } from 'node:url'
import fs from 'node:fs'
import path from 'node:path'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'

// Local equivalent of the nginx "location /flare/csv-data/" block:
// serves the repo's data/csv folder at /flare/csv-data/ for `npm run dev` and `npm run preview`.
// In the containers nginx does this instead, so this only affects local runs.
const CSV_URL_PREFIX = '/flare/csv-data/'
const CSV_DIR = fileURLToPath(new URL('../data/csv', import.meta.url))

function serveCsvData() {
  const middleware = (req, res, next) => {
    const urlPath = decodeURIComponent((req.url || '').split('?')[0])
    if (!urlPath.startsWith(CSV_URL_PREFIX)) return next()

    const filePath = path.join(CSV_DIR, urlPath.slice(CSV_URL_PREFIX.length))
    // Refuse paths that escape data/csv (e.g. ../../)
    if (!filePath.startsWith(CSV_DIR + path.sep)) {
      res.statusCode = 403
      return res.end()
    }
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      res.statusCode = 404
      return res.end()
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Cache-Control', 'no-cache') // always pick up freshly generated CSVs
    fs.createReadStream(filePath).on('error', next).pipe(res) //make sure any problem reading is passed to the next middleware instead of crashing the server
  }

  return {
    name: 'serve-csv-data',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: '/flare/',
  server: {
    port: 6100, // Change the port to 6100
  },
  plugins: [
    vue(),
    vueJsx(),
    serveCsvData(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  }
})
