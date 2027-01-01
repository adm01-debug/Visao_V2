import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import { visualizer } from 'rollup-plugin-visualizer';
// Uma VITE_* vazia no ambiente nao pode vencer o valor do arquivo .env.
//
// O Vite da precedencia a process.env sobre os arquivos .env. Uma variavel
// declarada no painel do Vercel SEM valor chega como string vazia, vence o
// .env.production e o bundle sai sem configuracao. Foi assim que o site de
// producao passou a servir tela branca em 2026-12-02: "supabaseUrl is
// required", #root sem filhos, e a URL do projeto em 0 dos 14 chunks, com o
// build local do mesmo commit embutindo-a 6 vezes.
//
// Variavel vazia nao e configuracao: e ausencia de configuracao. Removê-la de
// process.env devolve a precedencia ao arquivo, que e o que o repo versiona de
// proposito.
//
// As 6 linhas estao duplicadas em vite.config.ts e em
// scripts/check-supabase-build-env.mjs de proposito: o contrato de
// scripts/automation.config.json exige que todo caller de um helper seja ele
// mesmo um arquivo registrado, e vite.config.ts nao fica em scripts/. Duplicar
// 6 linhas transparentes custa menos que distorcer o registro. Se mexer em uma,
// mexa na outra.
const VITE_ENV_VAZIAS_IGNORADAS: string[] = [];
for (const nome of Object.keys(process.env)) {
  if (!nome.startsWith('VITE_')) continue;
  if (String(process.env[nome] ?? '').trim() !== '') continue;
  delete process.env[nome];
  VITE_ENV_VAZIAS_IGNORADAS.push(nome);
}
if (VITE_ENV_VAZIAS_IGNORADAS.length > 0) {
  // eslint-disable-next-line no-console
  console.warn(
    `[vite] ignorando ${VITE_ENV_VAZIAS_IGNORADAS.length} VITE_* vazia(s) do ambiente, ` +
      `o arquivo .env tem precedencia: ${VITE_ENV_VAZIAS_IGNORADAS.join(', ')}`
  );
}

// Build ID — injected at compile time for version mismatch detection
import { createHash } from 'node:crypto';
const BUILD_ID = createHash('sha256')
  .update(`${Date.now()}-${process.env.CI_JOB_ID || Math.random().toString(36)}`)
  .digest('hex')
  .slice(0, 12);
const BUILD_ID_TIMESTAMP = Date.now().toString();

/**
 * Libera no connect-src da CSP apenas o banco local de teste usado pelo E2E.
 *
 * O `index.html` declara uma CSP fixa (sem localhost) para o deploy. O job de
 * E2E sobe o banco local de teste (scripts/e2e-banco-local.mjs, porta 54531)
 * e marca so este build com `VITE_BUILD_ENV_MODO=test` e
 * `VITE_E2E_HARNESS=true`; sem esse allowlist o navegador recusa auth, REST,
 * functions e realtime do banco local. Fora do build de teste (Vercel e
 * producao) o plugin nao altera nada.
 */
function cspBancoLocalE2EPlugin(): Plugin {
  const ORIGENS_LOCAIS = [
    'http://localhost:54531',
    'http://127.0.0.1:54531',
    'ws://localhost:54531',
    'ws://127.0.0.1:54531',
  ];
  return {
    name: 'visao-csp-banco-local-e2e',
    apply: 'build',
    transformIndexHtml(html) {
      const modoTeste = process.env.VITE_BUILD_ENV_MODO === 'test';
      const harness = process.env.VITE_E2E_HARNESS === 'true';
      if (!modoTeste && !harness) return html;
      return html.replace(/(connect-src\s+)([^;]*)/i, (linha, prefixo, atual) => {
        const existentes = String(atual).trim().split(/\s+/).filter(Boolean);
        const novas = ORIGENS_LOCAIS.filter((origem) => !existentes.includes(origem));
        if (novas.length === 0) return linha;
        return prefixo + [...existentes, ...novas].join(' ');
      });
    },
  };
}

/**
 * Grava `dist/version.json` com o mesmo BUILD_ID injetado no bundle. Antes,
 * o arquivo era extraido do JS depois do build e saia como "unknown", e o
 * vigia de versao recarregava a aba de quem ja estava na versao certa.
 */
function versionJsonPlugin(): Plugin {
  return {
    name: 'visao-version-json',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ buildId: BUILD_ID, timestamp: Date.now() }),
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(async ({ mode }) => ({
  define: {
    __APP_BUILD_ID__: JSON.stringify(BUILD_ID),
    __BUILD_TIME__: BUILD_ID_TIMESTAMP,
  },
  server: {
    host: '::',
    port: 8080,
  },
  plugins: [
    react(),
    versionJsonPlugin(),
    cspBancoLocalE2EPlugin(),
    // `lovable-tagger` e importado sob demanda: o pacote declara
    // `tailwindcss/resolveConfig.js`, que nao existe no Tailwind 4. Um import
    // estatico aqui faz qualquer ferramenta que carregue este arquivo
    // (Storybook, por exemplo) morrer antes de compilar, mesmo com o plugin
    // desligado em producao.
    mode === 'development' && (await import('lovable-tagger')).componentTagger(),
    // Bundle report: só ativa quando ANALYZE=1 (ex.: `ANALYZE=1 bun run build`)
    // ou automaticamente no `bun run build:analyze`. Gera 3 artefatos em dist/stats/:
    //   - report.html (treemap interativo)
    //   - report.json (consumível por CI / scripts)
    //   - report-network.html (visão de dependências brutas)
    process.env.ANALYZE === '1' &&
      visualizer({
        filename: 'dist/stats/report.html',
        template: 'treemap',
        gzipSize: true,
        brotliSize: true,
        sourcemap: true,
        emitFile: false,
        open: false,
      }),
    process.env.ANALYZE === '1' &&
      visualizer({
        filename: 'dist/stats/report.json',
        template: 'raw-data',
        gzipSize: true,
        brotliSize: true,
        sourcemap: true,
        emitFile: false,
        open: false,
      }),
    process.env.ANALYZE === '1' &&
      visualizer({
        filename: 'dist/stats/report-network.html',
        template: 'network',
        gzipSize: true,
        brotliSize: true,
        sourcemap: true,
        emitFile: false,
        open: false,
      }),
  ].filter(Boolean),
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      react: path.resolve(__dirname, 'node_modules/react'),
      'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
      // Use jsPDF's UMD build (self-contained, no @babel/runtime imports).
      // The ESM build imports @babel/runtime helpers that Rolldown inlines at
      // the top level of vendor-pdf, creating helper exports that the entry
      // eagerly imports, pulling vendor-pdf (and jsPDF itself) onto the
      // critical path. The UMD build wraps everything in a UMD factory that
      // Rolldown wraps in a __cjs__ thunk — keeping all code inside the
      // factory body and away from the critical path.
      jspdf: path.resolve(__dirname, 'node_modules/jspdf/dist/jspdf.umd.min.js'),
      // Use jspdf-autotable's webpack UMD build instead of ESM. The ESM build's
      // top-level class code (DocHandler, etc.) gets placed at the top level of
      // vendor-pdf, exposing jsPDF markers that the critical-path guard detects.
      // The webpack UMD build is a CJS factory that Rolldown wraps in a __cjs__
      // thunk — all code (including jsPDF references) stays inside the factory
      // body, which the guard strips before scanning.
      'jspdf-autotable': path.resolve(
        __dirname,
        'node_modules/jspdf-autotable/dist/jspdf.plugin.autotable.js'
      ),
    },
  },
  optimizeDeps: {
    force: true,
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
    ],
    exclude: ['@mediapipe/pose', '@tensorflow/tfjs-backend-webgpu'],
  },
  build: {
    target: 'es2020',
    cssMinify: true,
    // Manifest do Vite habilitado para permitir que scripts (ex.: check-critical-path.mjs)
    // caminhem o grafo eager x lazy sem depender do modo ANALYZE.
    manifest: true,
    // Sourcemaps ligados quando ANALYZE=1 para o visualizer atribuir bytes por dep/módulo.
    sourcemap: process.env.ANALYZE === '1' ? 'hidden' : false,
    // Warning só dispara acima de 2.6MB. Os únicos chunks acima de 700kB são
    // vendor-ml (TensorFlow/face-api ≈ 2.5MB) e vendor-mapbox (≈ 1.8MB); ambos
    // são lazy-loaded (não entram no bundle inicial nem bloqueiam o LCP).
    // Regredir esse teto == alguém adicionou lib pesada ao caminho crítico.
    chunkSizeWarningLimit: 2600,
    rollupOptions: {
      external: ['@mediapipe/pose', '@tensorflow/tfjs-backend-webgpu'],
      output: {
        // Estratégia: manter vendors pesados fora do bundle inicial.
        // Funções (não objetos) permitem casar por caminho e capturar
        // sub-dependências que caem no chunk errado quando declaradas em array.
        manualChunks(id) {
          // Vite preload helper — force into eager vendor-react para não
          // "arrastar" um vendor lazy (jspdf/mapbox/ml) para o caminho crítico.
          if (
            id.includes('vite/preload-helper') ||
            id.includes('vite/dist/client/preload-helper')
          ) {
            return 'vendor-react';
          }
          if (!id.includes('node_modules')) return undefined;

          // React core (sempre no bundle inicial)
          if (/[\\/]node_modules[\\/](react|react-dom|react-router-dom|scheduler)[\\/]/.test(id)) {
            return 'vendor-react';
          }

          // @babel/runtime helpers — redirect to vendor-react so they are not
          // co-located with lazy vendor chunks (jspdf, mapbox-gl, etc.), which
          // would force an eager cross-chunk import from the entry and pull those
          // heavy chunks onto the critical path as a bundler side effect.
          if (id.includes('@babel/runtime')) return 'vendor-react';

          // react-helmet-async and its deps use class field syntax that Rolldown
          // compiles to _defineProperty calls. Keeping them in vendor-react ensures
          // the helper is defined there, preventing the entry from importing it from
          // vendor-pdf (which would make vendor-pdf eager and leak jsPDF onto the
          // critical path).
          if (
            id.includes('react-helmet-async') ||
            id.includes('react-fast-compare') ||
            id.includes('invariant') ||
            id.includes('shallowequal')
          )
            return 'vendor-react';

          // Data + estado
          if (id.includes('@tanstack/react-query')) return 'vendor-query';
          if (id.includes('@supabase/')) return 'vendor-supabase';

          // UI kits
          if (id.includes('@radix-ui/')) return 'vendor-radix';
          if (id.includes('framer-motion')) return 'vendor-motion';
          if (id.includes('lucide-react')) return 'vendor-icons';

          // Utilitários de data — consolidados em 1 chunk para evitar
          // que cada page-chunk carregue seu próprio subset de date-fns.
          if (/[\\/]node_modules[\\/]date-fns[\\/]/.test(id)) return 'vendor-date-fns';

          // Visualização / relatórios (lazy nos pages consumidores)
          if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts';
          if (id.includes('jspdf') || id.includes('html2canvas')) return 'vendor-pdf';

          // Mídia / mapas / ML (lazy)
          if (id.includes('mapbox-gl')) return 'vendor-mapbox';
          if (id.includes('hls.js')) return 'vendor-hls';
          if (
            id.includes('@tensorflow/') ||
            id.includes('@mediapipe/') ||
            id.includes('face-api')
          ) {
            return 'vendor-ml';
          }

          return undefined;
        },
      },
    },
  },
}));
