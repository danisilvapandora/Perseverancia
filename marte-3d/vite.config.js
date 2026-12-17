import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    strictPort: true,
    // OneDrive bloquea archivos grandes mientras se sincronizan: no vigilar modelos ni capturas
    watch: { ignored: ['**/public/models/**', '**/public/draco/**', '**/capturas/**'] },
    // La NASA bloquea al navegador por CORS: el servidor local pide el dato por nosotros
    proxy: {
      '/nasa': {
        target: 'https://mars.nasa.gov',
        changeOrigin: true,
        rewrite: (ruta) => ruta.replace(/^\/nasa/, ''),
        // El proxy se identifica como esta app (no reenvía las cabeceras del navegador)
        configure: (proxy) => {
          proxy.on('proxyReq', (req) => {
            req.setHeader('user-agent', 'marte-3d-clase (proxy de Vite)');
            for (const h of req.getHeaderNames()) {
              if (/^(origin|referer|cookie|sec-)/.test(h)) req.removeHeader(h);
            }
          });
        },
      },
    },
  },
});
