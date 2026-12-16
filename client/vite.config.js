import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import eslint from '@rollup/plugin-eslint';
import { sharedResolve, sharedServer } from '../shared/viteShared.mjs';

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    port: '3000',
    ...sharedServer,
  },
  plugins: [
    react(),
    {
      ...eslint({ include: 'src/**/*.+(js|jsx|ts|tsx)' }),
      enforce: 'pre',
      apply: 'build',
    },

  ],
  resolve: {
    alias: {
      '@': '/src', // Add this alias
      ...sharedResolve.alias, // "@shared/..." is the folder both apps use
    },
    dedupe: sharedResolve.dedupe,
  },
  build: {
    rollupOptions: {
      output: {
        // Big libraries go in files of their own so the browser can cache them (an app update
        // does not re-download React or MUI) and so a screen only fetches what it draws with.
        // The groups below that only some screens use (charts, calendar, spreadsheets, the
        // editor) are downloaded when one of those screens opens, not at the start.
        manualChunks(id) {
          if (!id.includes('node_modules/')) return undefined;
          const pkg = id.split('node_modules/').pop();
          if (/^(react|react-dom|scheduler|react-router|react-router-dom)\//.test(pkg)) return 'react';
          if (/^(@mui\/(material|system|styled-engine|utils|private-theming)|@emotion\/[^/]+)\//.test(pkg)) return 'mui';
          if (/^(chart\.js|chartjs-plugin-datalabels|react-chartjs-2|@kurkle\/[^/]+)\//.test(pkg)) return 'charts';
          if (/^@fullcalendar\//.test(pkg)) return 'calendar';
          if (/^xlsx\//.test(pkg)) return 'xlsx';
          if (/^(quill|react-quill-new|parchment|quill-delta)\//.test(pkg)) return 'editor';
          return undefined;
        },
      },
    },
  },
});
