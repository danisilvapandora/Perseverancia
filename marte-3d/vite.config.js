import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    strictPort: true,
    // OneDrive bloquea archivos grandes mientras se sincronizan: no vigilar modelos ni capturas
    watch: { ignored: ['**/public/models/**', '**/public/draco/**', '**/capturas/**'] },
  },
});
