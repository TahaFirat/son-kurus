import { stripTypeScriptTypes } from 'node:module'
import { fileURLToPath } from 'node:url'
import { defineConfig, type PreviewServer, type ViteDevServer } from 'vite'

const server = { host: '127.0.0.1', port: Number(process.env.PORT || 8000) }

function serveRadianceImages({ middlewares }: ViteDevServer | PreviewServer) {
  middlewares.use((req, res, next) => {
    if (req.url?.split('?')[0].match(/^\/assets\/env\/[\w.-]+\.hdr$/i)) {
      res.setHeader('Content-Type', 'image/vnd.radiance')
    }
    next()
  })
}

export default defineConfig({
  base: './',
  server,
  preview: server,
  resolve: {
    preserveSymlinks: true,
    alias: [{
      find: /^\/assets\/game\.js$/,
      replacement: fileURLToPath(new URL('./src/main.ts', import.meta.url)),
    }],
  },
  build: {
    rollupOptions: { output: { entryFileNames: 'assets/game.js' } },
    minify: false,
    cssMinify: false,
  },
  // Keep compilation in-process on hosts that disallow esbuild subprocesses.
  esbuild: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  plugins: [{
    name: 'radiance-mime',
    configureServer: serveRadianceImages,
    configurePreviewServer: serveRadianceImages,
  }, {
    name: 'native-ts',
    enforce: 'pre',
    transform(code, id) {
      if (id.endsWith('.ts')) return stripTypeScriptTypes(code)
    },
  }],
})
