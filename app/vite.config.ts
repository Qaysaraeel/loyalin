import react from '@vitejs/plugin-react'
import { networkInterfaces } from 'node:os'
import { defineConfig, type Connect, type Plugin } from 'vite'

// "/" is the landing page (public/index.html); every other page address opens the React app (app.html).
// vercel.json does the same online.
const pages: Connect.NextHandleFunction = (request, _response, next) => {
  const [path, query] = request.url!.split('?')
  if (path === '/') request.url = '/index.html'
  else if (request.headers.accept?.includes('text/html') && !/\.\w+$/.test(path!)) request.url = '/app.html' + (query ? `?${query}` : '')
  next()
}
const landing: Plugin = {
  name: 'landing',
  configureServer: server => { server.middlewares.use(pages) },
  configurePreviewServer: server => { server.middlewares.use(pages) },
}

export default defineConfig(({ mode }) => {
  // "npm run hp" shares the app on the local Wi-Fi, so customer links must use this computer's address instead of localhost.
  if (mode === 'hp') {
    const lan = Object.values(networkInterfaces()).flat().find(net => net?.family === 'IPv4' && !net.internal)
    if (lan) process.env.VITE_LINK_ORIGIN = `http://${lan.address}:5174`
  }
  return { plugins: [react(), landing], build: { rolldownOptions: { input: 'app.html' } } }
})
