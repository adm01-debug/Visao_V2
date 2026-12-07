/**
 * Montagem do envio Web Push (N-051) — puro, sem rede, para ser testado no Deno.
 *
 * A edge `push-notify` recebe um alerta e responde com os pedidos que devem ser
 * feitos a cada assinatura (endpoint + chaves + payload). O envio HTTP real
 * fica em `enviarPedidosPush`.
 */

export interface AssinaturaDoBanco {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  user_id: string;
}

export interface DadosDoAlerta {
  id: string;
  message: string;
  severity: "low" | "medium" | "high" | "critical" | string;
  camera_name?: string | null;
  camera_id?: string | null;
  created_at?: string | null;
}

export interface PedidoPush {
  assinaturaId: string;
  endpoint: string;
  payload: string;
  headers: Record<string, string>;
}

export const SEVERIDADES_PUSH = ["high", "critical"] as const;

/** Só alerta alto/crítico merece acordar alguém; o resto fica no sino. */
export function severidadeNotificavel(
  severity: string | null | undefined,
): boolean {
  return !!severity &&
    (SEVERIDADES_PUSH as readonly string[]).includes(severity);
}

/** Chaves inválidas quebram a criptografia e derrubam o lote inteiro — corta antes. */
export function assinaturaUtilizavel(
  a: AssinaturaDoBanco | null | undefined,
): boolean {
  if (!a) return false;
  if (!a.endpoint?.startsWith("https://")) return false;
  return !!a.p256dh && !!a.auth;
}

export function payloadDoAlerta(alerta: DadosDoAlerta): string {
  const titulo = alerta.severity === "critical"
    ? "🚨 Alerta crítico"
    : "⚠️ Alerta alto";
  const onde = alerta.camera_name ? ` — ${alerta.camera_name}` : "";
  return JSON.stringify({
    title: `${titulo}${onde}`,
    body: alerta.message,
    tag: alerta.id,
    severity: alerta.severity,
    data: {
      alertId: alerta.id,
      cameraId: alerta.camera_id ?? null,
      url: "/alertas",
    },
  });
}

export function montarPedidosPush(
  alerta: DadosDoAlerta,
  assinaturas: AssinaturaDoBanco[],
): PedidoPush[] {
  if (!severidadeNotificavel(alerta.severity)) return [];
  const payload = payloadDoAlerta(alerta);
  return assinaturas.filter(assinaturaUtilizavel).map((a) => ({
    assinaturaId: a.id,
    endpoint: a.endpoint,
    payload,
    headers: {
      "Content-Type": "application/json",
      "TTL": alerta.severity === "critical" ? "3600" : "600",
      "Urgency": alerta.severity === "critical" ? "high" : "normal",
    },
  }));
}

export type ResultadoEnvio =
  | { ok: true; status: number }
  | { ok: false; status: number; erro: string; assinaturaExpirada: boolean };

export function classificarRespostaPush(
  status: number,
  corpo: string,
): ResultadoEnvio {
  if (status >= 200 && status < 300) return { ok: true, status };
  const expirada = status === 404 || status === 410;
  return {
    ok: false,
    status,
    erro: corpo.slice(0, 500) || `HTTP ${status}`,
    assinaturaExpirada: expirada,
  };
}

/** Monta a atualização da linha da assinatura depois da tentativa. */
export function atualizacaoDaAssinatura(
  resultado: ResultadoEnvio,
  agora: Date = new Date(),
): Record<string, unknown> {
  const iso = agora.toISOString();
  if (resultado.ok) {
    return {
      ultimo_sucesso_em: iso,
      falhas_consecutivas: 0,
      ultimo_erro: null,
      atualizado_em: iso,
    };
  }
  return { ultimo_erro: resultado.erro.slice(0, 500), atualizado_em: iso };
}

/** Assinaturas que o push service declarou mortas (404/410) são removidas. */
export function deveRemoverAssinatura(resultado: ResultadoEnvio): boolean {
  return !resultado.ok && resultado.assinaturaExpirada;
}
