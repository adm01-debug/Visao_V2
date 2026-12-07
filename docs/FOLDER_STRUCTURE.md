# Folder Structure

```
Visao_V2/
├── .github/              # GitHub configs (workflows, ISSUE_TEMPLATE, CODEOWNERS)
├── .storybook/           # Storybook config
├── docs/                 # Documentation
├── k8s/                  # Kubernetes configs
├── public/               # Static assets
├── scripts/              # Utility scripts (gates de build, geração de SDK)
├── src/
│   ├── __tests__/        # Testes que atravessam módulos
│   ├── components/       # React components (agrupados por domínio: cameras,
│   │                     #   alerts, recordings, evidence, widgets, ui, ...)
│   ├── config/           # App configuration
│   ├── constants/        # Constantes compartilhadas
│   ├── contexts/         # React contexts
│   ├── data/             # Catálogos/estáticos do app
│   ├── hooks/            # Custom hooks
│   ├── i18n/             # Internationalization
│   │   └── locales/      # Translation files (pt-BR.json, en-US.json)
│   ├── integrations/     # Cliente Supabase e tipos gerados
│   ├── layouts/          # Layouts de página
│   ├── lib/              # Utilities, regras de domínio e integrações
│   ├── middleware/       # Guardas de rota/permissão
│   ├── pages/            # Page components (uma por rota)
│   ├── providers/        # Context providers
│   ├── sdk/              # SDK gerado (public/openapi.yaml → visao-api-client)
│   ├── services/         # API services
│   ├── stores/           # Zustand stores
│   ├── test/             # Setup/suporte de testes
│   ├── types/            # TypeScript types
│   └── utils/            # Utility functions
├── supabase/
│   ├── functions/        # Edge functions (Deno)
│   └── migrations/       # Database migrations
└── tests/
    ├── e2e/              # End-to-end tests (Playwright)
    ├── load/             # Testes de carga (k6)
    └── rls/              # Testes de RLS do banco
```

> **Não crie** `src/styles/`, `src/assets/`, `src/routes/`, `src/api/`,
> `src/features/`, `components/feedback/` nem `tests/integration/`: docs antigas
> citavam essas pastas, mas o projeto nunca as teve. Estilos ficam em
> `src/index.css` + Tailwind; assets em `public/`; rotas em `src/App.tsx`;
> chamadas de API em `src/services/`/`src/integrations/`.

## Conventions

- **Components**: PascalCase (e.g., `Button.tsx`)
- **Hooks**: camelCase with `use` prefix (e.g., `useAuth.ts`)
- **Utils**: camelCase (e.g., `formatDate.ts`)
- **Tests**: Same name + `.test.ts` suffix
- **Stories**: Same name + `.stories.tsx` suffix

---

_Last updated: 2026-12-07 (conferido contra `ls src/ src/components/ tests/`)_
