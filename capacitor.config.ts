import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.beratbayram.pofik',
  appName: 'Pofik',
  // `pnpm android:sync` builds here with `vite build --mode native`.
  webDir: 'dist-native',
  backgroundColor: '#bfe6fb',
  plugins: {
    SystemBars: {
      // Immersive: MainActivity lets a swipe show the bars for a moment only.
      hidden: true,
      initialViewportFitValueHint: 'cover',
    },
  },
}

export default config
