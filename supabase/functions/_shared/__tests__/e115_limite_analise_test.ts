/**
 * E115: limite de uso por pessoa nas 4 analises, do handler real ate a funcao
 * `public.consume_rate_limit` do banco. O provedor externo e simulado.
 *
 * Roda contra um Postgres descartavel (variavel E115_PG). Sem ela, os casos de
 * banco sao registrados mas ignorados: o modo memoria cobre os 4 handlers.
 */
import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { subir, subirSemBanco } from './apoio/servidorPostgrest.ts';

interface Edge {
  nome: string;
  corpo: Record<string, unknown>;
  limite: number;
  /** Marca no corpo da chamada ao provedor que identifica esta analise. */
  marca: string;
}

const JPEG =
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQcHBwcICAkKDQoNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/';
const EDGES: Edge[] = [
  { nome: 'analyze-image', corpo: { imageBase64: JPEG }, limite: 10, marca: 'security analyst' },
  {
    nome: 'analyze-license-plate',
    corpo: { image: 'data:image/jpeg;base64,' + JPEG },
    limite: 10,
    marca: 'placas de ve',
  },
  { nome: 'detect-faces', corpo: { imageBase64: JPEG }, limite: 30, marca: 'face detection' },
  {
    nome: 'compare-faces',
    corpo: { sourceImage: JPEG, targetImage: JPEG },
    limite: 10,
    marca: 'Compare the two provided faces',
  },
];

const base64url = (o: unknown) =>
  btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function jwt(sub: string): string {
  const agora = Math.floor(Date.now() / 1000);
  return (
    base64url({ alg: 'HS256', typ: 'JWT' }) +
    '.' +
    base64url({ sub, role: 'authenticated', aud: 'authenticated', exp: agora + 3600, iat: agora }) +
    '.c2lnbmF0dXJh'
  );
}

const OPERADOR = '11111111-1111-4111-8111-111111111111';
const VISUALIZADOR = '22222222-2222-4222-8222-222222222222';
const OUTRA_PESSOA = '33333333-3333-4333-8333-333333333333';
const TOK_OP = jwt(OPERADOR);
const TOK_VIEW = jwt(VISUALIZADOR);
const TOK_OUTRA = jwt(OUTRA_PESSOA);
const PAPEIS = {
  [OPERADOR]: ['operator'],
  [VISUALIZADOR]: ['viewer'],
  [OUTRA_PESSOA]: ['manager'],
};

const PG = Deno.env.get('E115_PG');
const RELOGIO = 1798775600;

type Tratar = (req: Request) => Response | Promise<Response>;

const carregadas = new Map<string, Tratar>();

// O rateLimiter abre um setInterval de limpeza ao ser importado. O Deno
// acusa vazamento do timer no primeiro teste que importa a edge. Guardo os
// timers abertos para limpar no fim de cada teste (o de memoria nao usa esse
// timer, o de banco nao passa por ele).
const g = globalThis as unknown as {
  __e115_timers?: ReturnType<typeof setInterval>[];
  __e115_setinterval_original?: typeof setInterval;
};
if (!g.__e115_setinterval_original) {
  g.__e115_setinterval_original = setInterval;
  g.__e115_timers = [];
  const orig = g.__e115_setinterval_original;
  (globalThis as unknown as { setInterval: typeof setInterval }).setInterval = ((
    fn: (...a: unknown[]) => void,
    ms?: number,
    ...args: unknown[]
  ) => {
    const id = (orig as unknown as (f: unknown, m?: number, ...a: unknown[]) => unknown)(
      fn,
      ms,
      ...args
    ) as ReturnType<typeof setInterval>;
    g.__e115_timers!.push(id);
    return id;
  }) as unknown as typeof setInterval;
}
function fecharTimers(): void {
  for (const id of g.__e115_timers ?? []) clearInterval(id);
  if (g.__e115_timers) g.__e115_timers.length = 0;
}

async function carregar(edge: string): Promise<Tratar> {
  const guardada = carregadas.get(edge);
  if (guardada) return guardada;
  const g = globalThis as unknown as { __e115_handlers?: Tratar[] };
  if (!g.__e115_handlers) g.__e115_handlers = [];
  // A edge chama `Deno.serve` direto: sem o import map o `deno test` subiria
  // servidores reais na porta 8000. Troco o serve por um que guarda o handler,
  // preservando as outras funcoes do Deno.
  const deno = Deno as unknown as { serve: ((...args: never[]) => unknown) | undefined };
  const original = (globalThis as unknown as { __e115_deno_serve_original?: typeof Deno.serve })
    .__e115_deno_serve_original;
  if (!original) {
    (
      globalThis as unknown as { __e115_deno_serve_original?: typeof Deno.serve }
    ).__e115_deno_serve_original = Deno.serve.bind(Deno);
    deno.serve = (handler: Tratar) => {
      g.__e115_handlers!.push(handler);
      return {
        finished: Promise.resolve(),
        close() {},
        shutdown: async () => {},
        ref() {},
        unref() {},
      };
    };
  }
  const antes = g.__e115_handlers!.length;
  await import(`../../${edge}/index.ts`);
  const tratar = g.__e115_handlers![antes];
  if (!tratar) throw new Error(`a edge ${edge} nao registrou handler`);
  carregadas.set(edge, tratar);
  return tratar;
}

function chamar(
  tratar: Tratar,
  corpo: Record<string, unknown> | null,
  token?: string
): Promise<Response> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-forwarded-for': '203.0.113.9',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (corpo === null) {
    return Promise.resolve(tratar(new Request('http://local/', { method: 'POST', headers })));
  }
  return Promise.resolve(
    tratar(new Request('http://local/', { method: 'POST', headers, body: JSON.stringify(corpo) }))
  );
}

// Sem banco por ultimo: uma queda (real) do banco deixa o limitador em memoria
// por alguns segundos, e o modo memoria e global ao modulo do limitador.
for (const edge of EDGES) {
  Deno.test(
    `E115 ${edge.nome}: sem token 401, visualizador 403 e provedor nao chamado`,
    async () => {
      const svc = PG
        ? await subir(PG, { papeis: PAPEIS, relogio: RELOGIO })
        : subirSemBanco({ papeis: PAPEIS });
      try {
        const tratar = await carregar(edge.nome);
        const semToken = await chamar(tratar, edge.corpo);
        assertEquals(semToken.status, 401);
        await semToken.text();
        const viewer = await chamar(tratar, edge.corpo, TOK_VIEW);
        assertEquals(viewer.status, 403);
        await viewer.text();
        assertEquals(svc.controle.chamadasAoProvedor, 0, `${edge.nome} nao pode chamar o provedor`);
      } finally {
        await svc.parar();
        fecharTimers();
      }
    }
  );

  Deno.test(`E115 ${edge.nome}: operador abaixo do limite passa e chega ao provedor`, async () => {
    const svc = PG
      ? await subir(PG, { papeis: PAPEIS, relogio: RELOGIO })
      : subirSemBanco({ papeis: PAPEIS });
    try {
      const tratar = await carregar(edge.nome);
      const r = await chamar(tratar, edge.corpo, TOK_OP);
      assertEquals(r.status, 200);
      assertEquals(r.headers.get('x-ratelimit-modo'), PG ? 'banco' : 'memoria');
      await r.text();
      assertEquals(svc.controle.chamadasAoProvedor, 1);
      if (PG) {
        const enviado = JSON.stringify(svc.controle.corpoDaUltimaChamada ?? {});
        assertEquals(enviado.includes(edge.marca), true, 'a chamada ao provedor e a analise certa');
      }
    } finally {
      await svc.parar();
      fecharTimers();
    }
  });

  Deno.test(`E115 ${edge.nome}: corpo vazio e recusado sem chamar o provedor`, async () => {
    const svc = PG
      ? await subir(PG, { papeis: PAPEIS, relogio: RELOGIO })
      : subirSemBanco({ papeis: PAPEIS });
    try {
      const tratar = await carregar(edge.nome);
      const r = await chamar(tratar, null, TOK_OP);
      // As edges respondem 500 quando o JSON do corpo nao abre; o que importa aqui
      // e que nada chega ao provedor.
      assertEquals(r.status >= 400, true, `${edge.nome} corpo vazio: ${r.status}`);
      await r.text();
      assertEquals(svc.controle.chamadasAoProvedor, 0);
    } finally {
      await svc.parar();
      fecharTimers();
    }
  });

  Deno.test({
    name: `E115 ${edge.nome}: ultima permitida passa, a seguinte recebe 429 e nova janela libera`,
    ignore: !PG,
    fn: async () => {
      const svc = await subir(PG!, { papeis: PAPEIS, relogio: RELOGIO });
      try {
        const tratar = await carregar(edge.nome);
        for (let i = 1; i <= edge.limite; i++) {
          const r = await chamar(tratar, edge.corpo, TOK_OP);
          assertEquals(r.status, 200, `${edge.nome} chamada ${i} de ${edge.limite}`);
          assertEquals(r.headers.get('x-ratelimit-modo'), 'banco');
          await r.text();
        }
        assertEquals(svc.controle.chamadasAoProvedor, edge.limite);
        const acima = await chamar(tratar, edge.corpo, TOK_OP);
        assertEquals(acima.status, 429, `${edge.nome} chamada ${edge.limite + 1}`);
        const corpo = (await acima.json()) as { retryAfterSeconds?: number };
        assertEquals(acima.headers.get('retry-after') !== null, true);
        assertEquals(typeof corpo.retryAfterSeconds, 'number');
        assertEquals(svc.controle.chamadasAoProvedor, edge.limite, 'provedor nao e chamado no 429');

        // Outra pessoa continua passando com a primeira esgotada.
        const outra = await chamar(tratar, edge.corpo, TOK_OUTRA);
        assertEquals(outra.status, 200);
        await outra.text();

        // A mesma pessoa, depois que a janela vira, volta a passar.
        svc.controle.relogio = RELOGIO + 60;
        const depois = await chamar(tratar, edge.corpo, TOK_OP);
        assertEquals(depois.status, 200);
        await depois.text();
      } finally {
        await svc.parar();
        fecharTimers();
      }
    },
  });

  Deno.test({
    name: `E115 ${edge.nome}: chamadas paralelas com uma vaga restante so deixam uma passar`,
    ignore: !PG,
    fn: async () => {
      const svc = await subir(PG!, { papeis: PAPEIS, relogio: RELOGIO });
      try {
        const tratar = await carregar(edge.nome);
        for (let i = 1; i < edge.limite; i++) {
          const r = await chamar(tratar, edge.corpo, TOK_OP);
          await r.text();
          assertEquals(r.status, 200);
        }
        const respostas = await Promise.all([
          chamar(tratar, edge.corpo, TOK_OP),
          chamar(tratar, edge.corpo, TOK_OP),
          chamar(tratar, edge.corpo, TOK_OP),
        ]);
        const status = respostas.map((r) => r.status).sort();
        for (const r of respostas) await r.text();
        assertEquals(status, [200, 429, 429], `${edge.nome} paralelas`);
        assertEquals(
          svc.controle.chamadasAoProvedor,
          edge.limite,
          'so a chamada permitida chega ao provedor'
        );
      } finally {
        await svc.parar();
        fecharTimers();
      }
    },
  });
}

Deno.test({
  name: 'E115 duas instancias: a mesma pessoa e somada no mesmo banco',
  ignore: !PG,
  fn: async () => {
    const instanciaA = await subir(PG!, { papeis: PAPEIS, relogio: RELOGIO });
    let instanciaB: Awaited<ReturnType<typeof subir>> | null = null;
    try {
      const tratar = await carregar('analyze-image');
      const corpo = EDGES[0].corpo;
      for (let i = 1; i <= 6; i++) {
        const r = await chamar(tratar, corpo, TOK_OP);
        assertEquals(r.status, 200, `instancia A chamada ${i}`);
        await r.text();
      }
      assertEquals(instanciaA.controle.chamadasAoProvedor, 6);

      // Segunda instancia: outro servidor apontando para o mesmo banco.
      instanciaB = await subir(PG!, { papeis: PAPEIS, relogio: RELOGIO });
      let passou = 0;
      let barrou = 0;
      for (let i = 1; i <= 8; i++) {
        const r = await chamar(tratar, corpo, TOK_OP);
        if (r.status === 200) passou++;
        if (r.status === 429) barrou++;
        await r.text();
      }
      assertEquals(passou, 4, 'segunda instancia recebe so as 4 vagas que sobraram');
      assertEquals(barrou, 4, 'segunda instancia recebe 429 nas 4 chamadas alem das 6 da primeira');
      assertEquals(instanciaB.controle.chamadasAoProvedor, 4, 'recusadas nao chegam ao provedor');

      // A contagem vive no banco: 10 permitidas e 4 recusadas na mesma linha.
      const c = new URL(PG!);
      const p = await new Deno.Command('psql', {
        args: [
          '-X',
          '-qAt',
          '-h',
          c.hostname,
          '-p',
          c.port || '5432',
          '-U',
          decodeURIComponent(c.username),
          '-d',
          decodeURIComponent(c.pathname.slice(1)),
          '-c',
          `select quantidade from public.rate_limit_hits where chave = 'analyze-image:u:${OPERADOR}'`,
        ],
        env: { ...Deno.env.toObject(), PGPASSWORD: decodeURIComponent(c.password) },
        stdin: 'null',
        stdout: 'piped',
        stderr: 'piped',
      }).output();
      assertEquals(
        new TextDecoder().decode(p.stdout).trim().split(/\r?\n/).pop(),
        '14',
        'a linha do banco soma as duas instancias'
      );
    } finally {
      await instanciaA.parar();
      fecharTimers();
      if (instanciaB) await instanciaB.parar();
    }
  },
});

Deno.test('E115 sem banco: operador recebe 200 com modo memoria visivel', async () => {
  const svc = subirSemBanco({ papeis: PAPEIS });
  try {
    for (const edge of EDGES) {
      const tratar = await carregar(edge.nome);
      const r = await chamar(tratar, edge.corpo, TOK_OP);
      assertEquals(r.status, 200, `${edge.nome} status`);
      assertEquals(r.headers.get('x-ratelimit-modo'), 'memoria', `${edge.nome} modo`);
      await r.text();
    }
  } finally {
    await svc.parar();
    fecharTimers();
  }
});
