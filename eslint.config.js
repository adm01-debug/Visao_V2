import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import unusedImports from 'eslint-plugin-unused-imports';
import tseslint from 'typescript-eslint';
import visaoRules from './eslint-rules/index.js';

export default tseslint.config(
  {
    ignores: [
      'dist',
      'build',
      'node_modules',
      '.npm-cache',
      'coverage',
      '.storybook',
      'storybook-static',
      'public/**',
      '**/*.min.js',
    ],
  },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    // Directives targeting advisory React Compiler rules (purity/immutability/refs/preserve-manual-memoization)
    // are intentionally kept even when the rules are toggled 'off' outside LINT_ADVISORY mode.
    linterOptions: {
      reportUnusedDisableDirectives: 'off',
    },
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'unused-imports': unusedImports,
      visao: visaoRules,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      'no-console': 'error',
      'no-debugger': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
      'no-unused-vars': 'off',
      // Replaced by unused-imports plugin below
      '@typescript-eslint/no-unused-vars': 'off',
      'unused-imports/no-unused-imports': 'error',
      'unused-imports/no-unused-vars': [
        'error',
        {
          vars: 'all',
          varsIgnorePattern: '^_',
          args: 'after-used',
          argsIgnorePattern: '^_',
          caughtErrors: 'all',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
        },
      ],
      // `any` implícito é barrado pelo tsconfig.strict; o explícito é barrado aqui
      // (exceções pontuais exigem eslint-disable com justificativa).
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/no-floating-promises': 'off',
      'react-hooks/rules-of-hooks': 'error',
      // exhaustive-deps gera ruído em hooks com refs/callbacks intencionalmente estáveis;
      // dependências críticas são revisadas em PR. Mantemos rules-of-hooks como erro.
      'react-hooks/exhaustive-deps': 'off',
      // Regras experimentais do React Compiler (advisory, não correctness).
      // Off por padrão para o gate CI (`--max-warnings=0`).
      // Rode `LINT_ADVISORY=1 npm run lint` para promovê-las a 'warn' em revisões.
      'react-hooks/set-state-in-effect': process.env.LINT_ADVISORY ? 'warn' : 'off',
      'react-hooks/purity': process.env.LINT_ADVISORY ? 'warn' : 'off',
      'react-hooks/immutability': process.env.LINT_ADVISORY ? 'warn' : 'off',
      'react-hooks/incompatible-library': process.env.LINT_ADVISORY ? 'warn' : 'off',
      'react-hooks/refs': process.env.LINT_ADVISORY ? 'warn' : 'off',
      'react-hooks/preserve-manual-memoization': process.env.LINT_ADVISORY ? 'warn' : 'off',

      // VISÃO Design System — prevent hardcoded colors
      'visao/no-hardcoded-colors': 'error',
    },
  },
  // Error boundaries precisam logar erros via console para diagnóstico em produção.
  {
    files: ['src/**/SectionErrorBoundary.tsx', 'src/**/ErrorBoundary.tsx'],
    rules: {
      'no-console': 'off',
    },
  },
  // Contexts/Providers/UI primitives intentionally co-export hooks/utilities
  // alongside components. React Fast Refresh constraint não se aplica neste padrão.
  {
    files: [
      'src/contexts/**/*.{ts,tsx}',
      'src/providers/**/*.{ts,tsx}',
      // Arquivos de rota só exportam `lazy(() => import(...))` — não há componente
      // local para o Fast Refresh preservar, então a regra não se aplica.
      'src/routes/**/*.{ts,tsx}',
      'src/components/ui/**/*.{ts,tsx}',
      'src/lib/lazyLoad.tsx',
      'src/components/LazyComponent.tsx',
      'src/components/ErrorBoundary.tsx',
      'src/components/PageSkeletons.tsx',
      'src/components/PaginationControls.tsx',
      'src/components/SearchInput.tsx',
      'src/components/AlertFilters.tsx',
      'src/components/FaceRecognitionOverlay.tsx',
      'src/components/clip-recorder/CompactClipControls.tsx',
      'src/components/heatmap/HeatmapMatrixTab.tsx',
      'src/components/recordings/ClipCard.tsx',
      'src/components/reports/ReportTypeSelector.tsx',
    ],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },
  // Test files: hex em assertions e `any` em mocks são esperados.
  {
    files: ['src/test/**/*.{ts,tsx}', 'src/**/*.test.{ts,tsx}', 'src/**/*.spec.{ts,tsx}'],
    rules: {
      'visao/no-hardcoded-colors': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  // Supabase Edge Functions rodam em Deno: `console` é o mecanismo de log oficial
  // e o payload do Supabase client chega como `Json`/`any` (sem types gerados no Deno).
  {
    files: ['supabase/functions/**/*.{ts,tsx}'],
    rules: {
      'no-console': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  // Testes: mocks e fixtures locais usam `any` deliberadamente.
  {
    files: ['tests/**/*.{ts,tsx}', 'supabase/functions/**/*.test.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  // scripts/: ferramentas de linha de comando (gates `db:check:*`, simulações, relatórios)
  // executadas via tsx/node — imprimir no terminal É a saída delas, como nas Edge Functions.
  {
    files: ['scripts/**/*.{ts,tsx}'],
    rules: {
      'no-console': 'off',
    },
  },
  // Cypress augmenta o namespace global `Cypress.Chainable` — padrão da lib.
  // Asserções Chai (`expect(x).to.exist`) são statements de expressão por design.
  {
    files: ['cypress/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-namespace': 'off',
      '@typescript-eslint/no-unused-expressions': 'off',
    },
  },
  // Config do Tailwind usa `require()` para carregar plugins (padrão do ecossistema).
  {
    files: ['tailwind.config.ts'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  }
);
