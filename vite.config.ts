import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  // `vite build --mode artifact` (see .env.artifact): the Claude artifact build.
  const artifact = mode === 'artifact'
  return {
  // The artifact is served from its own path: use relative asset URLs.
  base: artifact ? './' : '/',
  resolve: artifact ? { alias: { 'virtual:pwa-register/react': '/src/platform/pwa-stub.ts' } } : undefined,
  plugins: [
    react(),
    tailwindcss(),
    !artifact && VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      // The site sits behind a login cookie: fetch the manifest with credentials.
      useCredentials: true,
      includeAssets: ['icons/apple-touch-icon.png', 'icons/favicon-64.png'],
      manifest: {
        id: '/',
        name: 'Coach HQ',
        short_name: 'Coach HQ',
        description: 'Painel privado do negócio de coaching.',
        lang: 'pt-PT',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0b0d10',
        theme_color: '#0b0d10',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,webmanifest}'],
        navigateFallback: '/index.html',
        // The login pages are served by the edge function, never from the cache.
        navigateFallbackDenylist: [/^\/entrar/, /^\/sair/],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: { chunkSizeWarningLimit: 700 },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
}
})
