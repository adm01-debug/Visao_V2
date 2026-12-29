/**
 * N-056 (E058) — o remetente dos e-mails era fixo no codigo
 * (`alertas@visao.app`), um dominio sem comprovacao no provedor. Agora vem de
 * `ALERT_EMAIL_FROM`, e a falta dele nao quebra o envio: cai no padrao.
 */

/** Padrao assumido enquanto a variavel nao existir no projeto. */
export const REMETENTE_PADRAO = 'VISÃO Alertas <alertas@visao.app>';

/** Endereço de retorno para quando o envio falhar. */
export const RESPONDER_PARA_PADRAO = 'alertas@visao.app';

/**
 * `ALERT_EMAIL_FROM` aceita `Nome <email@dominio>` ou só `email@dominio`.
 * Valor sem `@` e descartado — remetente invalido derruba o envio inteiro no
 * provedor, e o padrao ao menos funciona.
 */
export function remetenteDoAlerta(valor: string | null | undefined): string {
  const bruto = (valor ?? '').trim();
  if (!bruto) return REMETENTE_PADRAO;
  const email = bruto.includes('<') ? bruto.split('<')[1]?.replace('>', '')?.trim() : bruto;
  if (!email || !email.includes('@')) return REMETENTE_PADRAO;
  return bruto;
}

/** Só o endereço, sem o nome — para `reply_to` e log (o nome nao importa ali). */
export function enderecoDoRemetente(valor: string | null | undefined): string {
  const bruto = remetenteDoAlerta(valor);
  const dentro = bruto.includes('<') ? bruto.split('<')[1]?.replace('>', '')?.trim() : bruto;
  return dentro && dentro.includes('@') ? dentro : RESPONDER_PARA_PADRAO;
}

export interface ConfigDeEnvioDeEmail {
  remetente: string;
  responderPara: string;
  /** Ausente = a edge responde 503 e deixa a fila intacta. */
  apiKey: string | null;
}

export function configDeEnvioDeEmail(
  env: (chave: string) => string | null | undefined
): ConfigDeEnvioDeEmail {
  const from = env('ALERT_EMAIL_FROM');
  const reply = env('ALERT_EMAIL_REPLY_TO');
  const apiKey = (env('RESEND_API_KEY') ?? '').trim();
  return {
    remetente: remetenteDoAlerta(from),
    responderPara: reply && reply.includes('@') ? reply.trim() : enderecoDoRemetente(from),
    apiKey: apiKey.length > 0 ? apiKey : null,
  };
}
