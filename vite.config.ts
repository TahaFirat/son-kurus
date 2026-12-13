import { stripTypeScriptTypes } from 'node:module'
import { fileURLToPath } from 'node:url'
import { defineConfig, type PreviewServer, type ViteDevServer } from 'vite'

const server = { host: '127.0.0.1', port: Number(process.env.PORT || 8000) }

function configurePreviewRoutes({ middlewares }: ViteDevServer | PreviewServer) {
  middlewares.use((req, res, next) => {
    const path = req.url?.split('?')[0] ?? ''
    if (path.startsWith('/api/')) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      if (path !== '/api/health') {
        res.statusCode = 404
        res.end(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Kaynak bulunamadı.' } }))
      } else if (req.method !== 'GET') {
        res.statusCode = 405
        res.setHeader('Allow', 'GET')
        res.end(JSON.stringify({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Bu istek yöntemi desteklenmiyor.' } }))
      } else {
        res.end(JSON.stringify({ ok: true }))
      }
      return
    }
    if (/^\/assets\/env\/[\w.-]+\.hdr$/i.test(path)) {
      res.setHeader('Content-Type', 'image/vnd.radiance')
    }
    next()
  })
}

export default defineConfig({
  base: './',
  server: { ...server, hmr: { overlay: false } },
  preview: server,
  resolve: {
    preserveSymlinks: true,
    alias: [{
      find: /^\/assets\/game\.js$/,
      replacement: fileURLToPath(new URL('./src/main.ts', import.meta.url)),
    }],
  },
  build: {
    rollupOptions: {
      input: { game: 'index.html', sokak: 'sokakta-hayatta-kalma.html' },
      output: { entryFileNames: 'assets/[name].js' },
    },
    minify: false,
    cssMinify: false,
  },
  // Keep compilation in-process on hosts that disallow esbuild subprocesses.
  esbuild: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  plugins: [{
    name: 'game-preview',
    configureServer: configurePreviewRoutes,
    configurePreviewServer: configurePreviewRoutes,
  }, {
    name: 'native-ts',
    enforce: 'pre',
    transform(code, id) {
      if (id.endsWith('.ts')) return stripTypeScriptTypes(code)
    },
  }],
})
