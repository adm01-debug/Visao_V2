// N-167: telas de diagnostico nao sao expostas no build de producao.
// Harnesses de teste existem no dev server e, so quando o build e feito com
// VITE_E2E_HARNESS=true, no build servido pelo CI de E2E.
export const DEV_ROUTES_ENABLED = import.meta.env.DEV || import.meta.env.VITE_DEV_ROUTES === 'true';
export const E2E_HARNESS_ENABLED =
  import.meta.env.DEV || import.meta.env.VITE_E2E_HARNESS === 'true';
