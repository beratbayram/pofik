/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const isTest = Boolean(process.env.VITEST)

export default defineConfig(({ mode }) => {
  // The web build is served from the root of pofik.beratbayram.com. The Android and
  // iOS apps (`--mode native`) load files from disk: relative paths, no service worker.
  const native = mode === 'native'
  const base = native ? './' : '/'

  return {
    base,
    plugins: [
      react(),
      !isTest &&
        VitePWA({
          disable: native,
          registerType: 'prompt',
          injectRegister: false,
          scope: base,
          pwaAssets: { config: true, overrideManifestIcons: true },
          manifest: {
            id: base,
            name: 'Pofik',
            short_name: 'Pofik',
            description: 'Help Pofik catch flies with a springy tongue. Never lick a bee.',
            lang: 'en',
            theme_color: '#78c6f0',
            background_color: '#bfe6fb',
            display: 'fullscreen',
            display_override: ['fullscreen', 'standalone'],
            orientation: 'portrait',
            start_url: base,
            scope: base,
            categories: ['games', 'entertainment'],
          },
          workbox: {
            globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
            // Baloo 2 ships Devanagari and Vietnamese files that English and Turkish never load.
            globIgnores: ['**/*-devanagari-*', '**/*-vietnamese-*'],
            cleanupOutdatedCaches: true,
          },
        }),
    ],
    build: {
      // A separate folder, so a web build can't end up inside the app by mistake.
      outDir: native ? 'dist-native' : 'dist',
      target: 'es2022',
      // Pixi alone is ~550 kB minified (~160 kB gzipped); that is expected.
      chunkSizeWarningLimit: 600,
      rolldownOptions: {
        output: {
          // Separate long-lived vendor chunks so game updates don't invalidate them in caches.
          codeSplitting: {
            groups: [
              {
                name: (id: string) =>
                  /[\\/]node_modules[\\/]pixi\.js[\\/]/.test(id) ? 'pixi' : null,
              },
              { name: (id: string) => (id.includes('node_modules') ? 'vendor' : null) },
            ],
          },
        },
      },
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
    },
  }
})
