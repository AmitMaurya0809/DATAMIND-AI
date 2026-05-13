import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    hmr: {
      overlay: false,   // ← hides the red error overlay in browser
    },
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('error', (err, _req, res) => {
            // Only warn once — not on every retry
            if (!proxy._warned) {
              proxy._warned = true;
              console.warn('\n⚠️  [DataMind] Backend not running on :4000');
              console.warn('   Fix: cd backend && npm run dev\n');
            }
            if (res && !res.headersSent) {
              res.writeHead(503, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: 'Backend offline. Run: cd backend && npm run dev' }));
            }
          });
          // Reset warning flag every 30s so it shows again if still broken
          setInterval(() => { proxy._warned = false; }, 30000);
        },
      },
      '/socket.io': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        ws: true,
        configure: (proxy) => {
          // Completely silent — useSocket hook handles reconnection itself
          proxy.on('error', () => {});
        },
      },
    },
  },
})