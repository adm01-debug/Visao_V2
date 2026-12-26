// E029: administradores passam a precisar do segundo fator (AAL2) nas telas e na
// edge `admin-users`. A decisao D26 ainda nao tem resposta, entao a exigencia
// fica pronta e desligada ate a data abaixo. Para ligar, basta ajustar
// `INICIO_MFA_ADMIN` (ou definir VITE_MFA_ADMIN_OBRIGATORIO_EM=off / uma data).

/** Data de inicio da exigencia. `null` = nunca (recomendacao D26 opcao A: 7 dias de aviso). */
export const INICIO_MFA_ADMIN: string | null = '2027-01-15T00:00:00Z';

function inicioConfigurado(): string | null {
  const bruto = import.meta.env.VITE_MFA_ADMIN_OBRIGATORIO_EM as string | undefined;
  return bruto === undefined || bruto === '' ? INICIO_MFA_ADMIN : bruto;
}

/**
 * Verdadeiro quando a exigencia de segundo fator para administrador ja vale.
 * `inicio` permite fixar a data (testes e simulacao) sem mexer na configuracao.
 */
export function mfaAdminObrigatorio(agora: Date = new Date(), inicio?: string | null): boolean {
  const bruto = inicio === undefined ? inicioConfigurado() : inicio;
  if (!bruto || bruto === 'off') return false;
  const data = new Date(bruto);
  if (Number.isNaN(data.getTime())) return false;
  return agora.getTime() >= data.getTime();
}
