import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { homeFallback, searchPages, sitemap } from './seo/render.ts'

// Writes the static search pages (/en/, /fa/, /en/<game>/, /fa/<game>/) and sitemap.xml, so Google
// has real text to index in both languages. Their Play links open the app (see readDeepLink).
// The app's own page (/) also carries the games and links to their search pages in its HTML.
function searchPagesPlugin(): Plugin {
  return {
    name: 'bazimoon-search-pages',
    apply: 'build',
    transformIndexHtml: (html) => html.replace('<!--seo-home-->', homeFallback()),
    generateBundle() {
      for (const [fileName, source] of searchPages()) this.emitFile({ type: 'asset', fileName, source })
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap() })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    searchPagesPlugin(),
    VitePWA({
      // A new version waits until the player taps "Update now" (see UpdatePrompt).
      registerType: 'prompt',
      includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Bazimoon',
        short_name: 'Bazimoon',
        description: 'Daily puzzles, word games, arcade games and Mafia nights with friends.',
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0B0D1A',
        theme_color: '#0B0D1A',
        lang: 'en',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The app shell, game code and word lists are cached so solo games open offline.
        globPatterns: ['index.html', '*.js', 'assets/**/*.{js,css,woff2}', 'favicon.*', '*icon*.png', 'pwa-*.png'],
        maximumFileSizeToCacheInBytes: 2 * 1024 * 1024,
        globIgnores: [
          'en/**', 'fa/**', 'images/mafia-roles/**', 'images/cards/**',
          'assets/voiceSession-*.js', 'assets/AgoraRTC*.js', 'assets/AdminApp-*',
          'assets/world-*.js', 'assets/Mafia*-*', 'assets/Shelem*-*', 'assets/CreateTableScreen-*',
          'assets/RecapScreen-*', 'assets/RolePortrait-*', 'assets/parts-*.js',
          // These social screens also require a connection. Keep all solo games and word lists.
          'assets/Clan*Screen-*', 'assets/FriendsScreen-*', 'assets/LeagueScreen-*',
          'assets/CoupleRoute-*', 'assets/questions-*.js',
        ],
        navigateFallback: '/index.html',
        // The API, SignalR and the admin console always go to the network.
        navigateFallbackDenylist: [/^\/api\//, /^\/hubs\//, /^\/admin/, /^\/(en|fa)(\/|$)/],
        cleanupOutdatedCaches: true,
        // Push and notification-click handlers live in public/push-sw.js.
        importScripts: ['push-sw.js'],
        runtimeCaching: [
          // Precache routes take precedence. Cache other hashed chunks on first use.
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && /^\/assets\/.+\.(js|css)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'game-chunks', expiration: { maxEntries: 48, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && url.pathname.startsWith('/images/'),
            handler: 'CacheFirst',
            options: { cacheName: 'game-art', expiration: { maxEntries: 160, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts', expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
    }),
  ],
})
