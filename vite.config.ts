import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Path for automatic fallback injection
const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['VITE_', 'NEXT_PUBLIC_']);
  const hasUserEnv = !!(
    env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    env.VITE_FIREBASE_API_KEY ||
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    process.env.VITE_FIREBASE_API_KEY
  );

  let firebaseEnv: Record<string, string> = {};
  if (!hasUserEnv && fs.existsSync(firebaseConfigPath)) {
    try {
      const config = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8'));
      firebaseEnv = {
        'import.meta.env.VITE_FIREBASE_API_KEY': JSON.stringify(config.apiKey),
        'import.meta.env.VITE_FIREBASE_AUTH_DOMAIN': JSON.stringify(config.authDomain),
        'import.meta.env.VITE_FIREBASE_PROJECT_ID': JSON.stringify(config.projectId),
        'import.meta.env.VITE_FIREBASE_STORAGE_BUCKET': JSON.stringify(config.storageBucket),
        'import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID': JSON.stringify(config.messagingSenderId),
        'import.meta.env.VITE_FIREBASE_APP_ID': JSON.stringify(config.appId),
        'import.meta.env.VITE_FIREBASE_MEASUREMENT_ID': JSON.stringify(config.measurementId || ''),
        
        'import.meta.env.NEXT_PUBLIC_FIREBASE_API_KEY': JSON.stringify(config.apiKey),
        'import.meta.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN': JSON.stringify(config.authDomain),
        'import.meta.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID': JSON.stringify(config.projectId),
        'import.meta.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET': JSON.stringify(config.storageBucket),
        'import.meta.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID': JSON.stringify(config.messagingSenderId),
        'import.meta.env.NEXT_PUBLIC_FIREBASE_APP_ID': JSON.stringify(config.appId),
        'import.meta.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID': JSON.stringify(config.measurementId || '')
      };
    } catch (e) {
      console.warn("Failed to parse firebase-applet-config.json");
    }
  }

  return {
    envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
    define: {
      ...firebaseEnv
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        devOptions: {
          enabled: true,
          type: 'module',
          navigateFallback: 'index.html',
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
          navigateFallback: '/index.html'
        },
        manifest: {
          name: 'NOMAD Events',
          short_name: 'NOMAD',
          description: 'Explore and manage local events and missions.',
          theme_color: '#0f172a',
          background_color: '#ffffff',
          display: 'standalone',
          icons: [
            {
              src: 'pwa-icon.svg',
              sizes: '192x192 512x512',
              type: 'image/svg+xml'
            }
          ]
        }
      })
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
