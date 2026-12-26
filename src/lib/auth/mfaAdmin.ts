// E029: administradores passam a precisar do segundo fator (AAL2) nas telas e na
// edge `admin-users`. A decisao D26 ainda nao tem resposta, entao a exigencia
// fica pronta e desligada ate a data abaixo. Trocar a data (ou usar
// VITE_MFA_ADMIN_OBRIGATORIO_EM=off) sem mexer no restante do codigo.

/** Data de inicio da exigencia. `null` = nunca (recomendacao D26 opcao A: 7 dias de aviso). */
export const INICIO_MFA_ADMIN: string | null = '2027-01-15T00:00:00Z';

/** Lida pelo ProtectedRoute: admin sem AAL2 vai para /security. */
export function mfaAdminObrigatorio(agora: Date = new Date()): boolean {
  const bruto = import.meta.env.VITE_MFA_ADMIN_OBRIGATORIO_EM as string | undefined;
  const inicio = bruto === undefined ? INICIO_MFA_ADMIN : bruto;
  if (!inicio || inicio === 'off') return false;
  const data = new Date(inicio);
  if (Number.isNaN(data.getTime())) return false;
  return agora.getTime() >= data.getTime();
}
