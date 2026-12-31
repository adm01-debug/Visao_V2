// Wave Fortress 4 — mascarador global de segredos em logs de edge functions.
// Escopo: URLs `scheme://user:pass@host` (RTSP/HTTP/etc.), robusto a `@`/`:` na senha,
// tokens `Authorization: Bearer ...` e query strings `?password=`/`?token=`/`?apikey=`.

// Encontra `scheme://` (esquema RFC 3986: letra + [a-z0-9+-.]).
const SCHEME_RE = /([a-zA-Z][a-zA-Z0-9+.-]*):\/\//g;

/**
 * Mascara userinfo em URLs mesmo quando a senha contém `@` ou `:`.
 * Estratégia: localiza o ÚLTIMO `@` antes do primeiro delimitador de authority
 * (`/`, `?`, `#`, espaço, aspas) — RFC 3986 §3.2.
 */
export function maskString(input: string): string {
  if (!input) return input;
  let out = '';
  let cursor = 0;
  SCHEME_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = SCHEME_RE.exec(input)) !== null) {
    const authStart = m.index + m[0].length;
    // Fim da authority: primeiro delimitador após scheme://
    let end = authStart;
    while (end < input.length && !/[/?#\s"'`<>]/.test(input[end])) end++;
    const authority = input.slice(authStart, end);
    const at = authority.lastIndexOf('@');
    if (at > 0) {
      // Há userinfo → substitui
      out += input.slice(cursor, authStart) + '***:***@' + authority.slice(at + 1);
      cursor = end;
    }
  }
  out += input.slice(cursor);

  // Query params sensíveis: ?password=..., &token=..., ?apikey=...
  out = out.replace(
    /([?&](?:password|passwd|pwd|token|apikey|api_key|secret|access_token)=)([^&\s"'`<>]+)/gi,
    '$1***'
  );

  // Token de bot do Telegram, no caminho da chamada (`/bot<id>:<chave>/`) ou solto no texto.
  out = out.replace(/(\/bot)[^/\s"'`<>]+(?=\/|$)/g, (m, inicio: string) =>
    m.includes(':') ? `${inicio}***` : m
  );
  out = out.replace(/\b\d{6,12}:[A-Za-z0-9_-]{30,}/g, '***');

  // Authorization: Bearer <token>
  out = out.replace(/(Authorization:\s*Bearer\s+)([A-Za-z0-9._-]+)/gi, '$1***');

  return out;
}

export function maskSecrets(input: unknown): unknown {
  if (input === null || input === undefined) return input;
  if (typeof input === 'string') return maskString(input);
  if (Array.isArray(input)) return input.map(maskSecrets);
  if (typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      // Redige valores de chaves obviamente sensíveis independentemente do tipo
      if (
        /password|passwd|pwd|secret|token|apikey|api_key|authorization/i.test(k) &&
        typeof v === 'string' &&
        v
      ) {
        out[k] = '***';
      } else {
        out[k] = maskSecrets(v);
      }
    }
    return out;
  }
  return input;
}

// E039 ? mascarador de dado pessoal em logs de edge functions.
// Escopo: placa de veiculo, e-mail, telefone, chatId de Telegram, `full_name`
// e CPF. Nao toca em `audit_logs` (escopo da auditoria continua integro).

const EMAIL_RE = /([A-Za-z0-9._%+-]+)@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g;
const PLATE_MERCOSUL_RE = /\b([A-Z]{3})([0-9])([A-Z0-9]{2})([0-9])\b/g;
const PLATE_ANTIGA_RE = /\b([A-Z]{3})([0-9]{4})\b/g;
const CPF_RE = /\b(\d{3})\.?(\d{3})\.?(\d{3})-?(\d{2})\b/g;
const PHONE_RE = /(\+?\d{2}[\s-]?)?\(?\d{2}\)?[\s-]?9?\d{4}[\s-]?\d{4}\b/g;

function maskEmailInText(text: string): string {
  return text.replace(EMAIL_RE, (_m, user: string, domain: string) => {
    const inicio = user.slice(0, 1);
    return `${inicio}***@${domain}`;
  });
}

function maskPlacasInText(text: string): string {
  return text
    .replace(
      PLATE_MERCOSUL_RE,
      (_m, a: string, d: string, meio: string, fim: string) => `${a}${d}**${fim}`
    )
    .replace(PLATE_ANTIGA_RE, (_m, a: string, d: string) => `${a}${d.slice(0, 2)}**`);
}

function maskCpfInText(text: string): string {
  return text.replace(CPF_RE, (_m, a: string) => `${a}.***.***-**`);
}

function maskTelefoneInText(text: string): string {
  return text.replace(PHONE_RE, (full: string) => {
    const d = full.replace(/\D/g, '');
    if (d.length < 10 || d.length > 13) return full;
    return `***${d.slice(-4)}`;
  });
}

/**
 * Mascara dado pessoal em uma string livre (mensagem de erro, URL, chave).
 * Mantem o formato reconhecivel para diagnostico sem guardar o dado.
 */
export function maskPiiString(input: string): string {
  if (!input) return input;
  let out = input;
  out = maskEmailInText(out);
  out = maskCpfInText(out);
  out = maskPlacasInText(out);
  out = maskTelefoneInText(out);
  return out;
}

const PII_KEY_RE =
  /^(plate|placa|license_?plate|chat_?id|chatid|email|e_?mail|phone|telefone|celular|full_?name|nome_completo|cpf|cpf_cnpj|document|documento)$/i;

function maskPiiValue(v: string): string {
  if (!v) return v;
  // Codigo numerico (chatId, documento): guarda so os 4 ultimos digitos.
  if (/^\d{6,}$/.test(v)) return `***${v.slice(-4)}`;
  // Nome, placa e demais valores da chave: nao ha formato seguro a preservar,
  // entao o valor inteiro sai do registro.
  return '***';
}

/**
 * Mascara dado pessoal em qualquer estrutura (string, array ou objeto).
 * Chaves de dado pessoal recebem m?scara independentemente do formato do valor.
 */
export function maskPii(input: unknown): unknown {
  if (input === null || input === undefined) return input;
  if (typeof input === 'string') return maskPiiString(input);
  if (Array.isArray(input)) return input.map(maskPii);
  if (typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (PII_KEY_RE.test(k)) {
        if (typeof v === 'string') out[k] = maskPiiValue(v);
        else if (typeof v === 'number') out[k] = maskPiiValue(String(v));
        else out[k] = v === null || v === undefined ? v : '***';
      } else {
        out[k] = maskPii(v);
      }
    }
    return out;
  }
  return input;
}
