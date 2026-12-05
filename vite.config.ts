import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { VitePWA } from 'vite-plugin-pwa';

const isSingleFile = process.env.SINGLE_FILE === '1';

export default defineConfig({
  base: './',
  plugins: isSingleFile
    ? [viteSingleFile()]
    : [
        VitePWA({
          registerType: 'autoUpdate',
          injectRegister: null,
          manifestFilename: 'manifest.webmanifest',
          manifest: {
            name: '恐龙世界识字游戏',
            short_name: '恐龙识字岛',
            description: '适合 3～6 岁儿童的 2.5D 立体绘本恐龙岛识字游戏',
            start_url: './',
            scope: './',
            display: 'standalone',
            orientation: 'any',
            background_color: '#97dce0',
            theme_color: '#97dce0',
            lang: 'zh-CN',
            icons: [
              {
                src: './icons/icon-192.png',
                sizes: '192x192',
                type: 'image/png',
                purpose: 'any',
              },
              {
                src: './icons/icon-512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'any',
              },
              {
                src: './icons/icon-maskable-512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'maskable',
              },
            ],
          },
          workbox: {
            globPatterns: ['**/*.{js,css,html,webp,png,svg,json,webmanifest}'],
            maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
            cleanupOutdatedCaches: true,
            clientsClaim: true,
            skipWaiting: true,
            runtimeCaching: [
              {
                urlPattern: /audio\/voice\/.*\.mp3$/,
                handler: 'CacheFirst',
                options: {
                  cacheName: 'dino-voice-cache-v1',
                  rangeRequests: true,
                  cacheableResponse: {
                    statuses: [0, 200],
                  },
                  expiration: {
                    maxEntries: 350,
                    maxAgeSeconds: 60 * 60 * 24 * 90,
                  },
                },
              },
            ],
          },
        }),
      ],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: isSingleFile ? 100_000_000 : 4096,
  },
});
