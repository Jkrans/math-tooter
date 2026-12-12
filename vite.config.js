import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    // Makes the app installable (home screen / "Install app") and playable
    // offline: a service worker saves every file after the first visit.
    VitePWA({
      registerType: 'autoUpdate', // pick up new deploys on the next launch
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Math Tooter',
        short_name: 'Math Tooter',
        description: 'Multiplication practice — the tooty way.',
        theme_color: '#3C3489',
        background_color: '#f0eeff',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Cache everything the game needs, including the fart sounds and font
        globPatterns: ['**/*.{js,css,html,svg,png,webp,mp3,woff,woff2}'],
      },
    }),
  ],
})
