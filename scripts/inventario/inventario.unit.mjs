// Testes das funcoes puras do inventario do estado real.
// Rodar: node --test scripts/inventario/inventario.unit.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  extrairInventario,
  conferirOrigem,
  montarInventario,
  rodaTodoDia,
  compararEdges,
  contarUsoNoCodigo,
  PARECE_CREDENCIAL,
  PROJETO_OFICIAL,
  chamarApi,
  tabelasDosTipos,
} from './gerar-banco.mjs';
import { semCarimbos, mudou, PADRAO } from './mudou-conteudo.mjs';
import {
  extrairChamadas,
  extrairImports,
  resolverImport,
  lerUrls,
  lerMenu,
  rotasComLinkInterno,
  ARQUIVO_ROTAS,
  ARQUIVO_MENU,
  ARQUIVO_MENU_LATERAL,
} from './gerar-rotas.mjs';

const RAIZ = path.resolve(import.meta.dirname, '..', '..');

const respostaMinima = (extra = {}) => ({
  format_version: 1,
  medido_em: '2026-01-01T00:00:00Z',
  resumo: { tabelas_public: 2, ledger_versao_max: '20260101000000', ledger_registros: 10 },
  tabelas: [
    {
      nome: 'cameras',
      rls: true,
      policies: 2,
      triggers: 0,
      linhas: 5,
      bytes: 1,
      citada_no_banco: true,
    },
    {
      nome: 'alerts',
      rls: false,
      policies: 0,
      triggers: 0,
      linhas: 0,
      bytes: 1,
      citada_no_banco: false,
    },
  ],
  cron: { jobs: [], horas_paradas_7d: [], historico: { mais_de_7_dias: 0 } },
  storage: { buckets: [] },
  ...extra,
});

test('extrairInventario aceita objeto direto, envelope rows e envelope do MCP', () => {
  const alvo = respostaMinima();
  assert.equal(extrairInventario(alvo).tabelas.length, 2);
  assert.equal(extrairInventario({ rows: [{ inventario: alvo }] }).format_version, 1);
  assert.equal(
    extrairInventario({ result: { content: [{ type: 'text', text: JSON.stringify(alvo) }] } })
      .medido_em,
    '2026-01-01T00:00:00Z'
  );
  assert.equal(extrairInventario(JSON.stringify(alvo)).resumo.tabelas_public, 2);
});

test('extrairInventario recusa entrada sem as chaves do banco.sql atual', () => {
  const { storage, ...semStorage } = respostaMinima();
  assert.throws(() => extrairInventario(semStorage), /entrada sem as chaves: storage/);
  assert.throws(
    () => extrairInventario({ ...respostaMinima(), format_version: 9 }),
    /format_version 9/
  );
  assert.throws(() => extrairInventario({ ...respostaMinima(), tabelas: [] }), /sem tabelas/);
});

test('conferirOrigem recusa resposta de outro banco e ledger atrasado', () => {
  const dado = respostaMinima();
  const tipos = ['cameras', 'alerts'];
  assert.deepEqual(conferirOrigem(dado, tipos), {
    tabelas_em_comum_com_os_tipos: 2,
    tabelas_nos_tipos: 2,
  });
  assert.throws(
    () => conferirOrigem(dado, [...tipos, 'a', 'b', 'c', 'd']),
    new RegExp(PROJETO_OFICIAL)
  );
  const versoes = Array.from({ length: 30 }, (_, i) => String(20260101000000 + i));
  assert.throws(() => conferirOrigem(dado, tipos, versoes), new RegExp(PROJETO_OFICIAL));
  const emDia = {
    ...dado,
    resumo: { ...dado.resumo, ledger_versao_max: versoes.at(-1), ledger_registros: 30 },
  };
  assert.equal(conferirOrigem(emDia, tipos, versoes).migrations_no_repo, 30);
});

test('conferirOrigem: fronteira exata dos 90% de tabelas em comum', () => {
  // 100 tabelas nos tipos; resposta cobre 89 (< 90%, rejeita), 90 (= 90%, aceita) e 92 (aceita).
  const tipos = Array.from({ length: 100 }, (_, i) => `t${i}`);
  const dadoCom = (n) =>
    respostaMinima({
      tabelas: tipos.slice(0, n).map((nome) => ({
        nome,
        rls: true,
        policies: 1,
        triggers: 0,
        linhas: 0,
        bytes: 0,
        citada_no_banco: false,
      })),
    });
  assert.throws(() => conferirOrigem(dadoCom(89), tipos), new RegExp(PROJETO_OFICIAL));
  assert.equal(conferirOrigem(dadoCom(90), tipos).tabelas_em_comum_com_os_tipos, 90);
  assert.equal(conferirOrigem(dadoCom(92), tipos).tabelas_em_comum_com_os_tipos, 92);
});

test('montarInventario aponta RLS, cron e bucket publico', () => {
  const dado = respostaMinima({
    cron: {
      jobs: [
        { nome: 'ok', agenda: '*/5 * * * *', ativo: true, execucoes_24h: 10, taxa_falha_7d_pct: 0 },
        {
          nome: 'ruim',
          agenda: '*/5 * * * *',
          ativo: true,
          execucoes_24h: 10,
          taxa_falha_7d_pct: 40,
        },
        { nome: 'mudo', agenda: '0 3 * * *', ativo: true, execucoes_24h: 0, taxa_falha_7d_pct: 0 },
        {
          nome: 'desligado',
          agenda: '0 3 * * *',
          ativo: false,
          execucoes_24h: 0,
          taxa_falha_7d_pct: 99,
        },
      ],
      horas_paradas_7d: [],
      historico: { mais_de_7_dias: 0 },
    },
    storage: {
      buckets: [
        { nome: 'publico', publico: true, policies: 1 },
        { nome: 'fechado', publico: false, policies: 0 },
      ],
    },
  });
  const inv = montarInventario(dado, {
    cameras: { src: 3, edges: 0 },
    alerts: { src: 0, edges: 0 },
  });
  const tipos = Object.fromEntries(inv.alertas.map((a) => [a.tipo, a.detalhe]));
  assert.deepEqual(tipos.tabela_sem_rls, ['alerts']);
  assert.deepEqual(tipos.cron_falhando, ['ruim (40% em 7d)']);
  assert.deepEqual(tipos.cron_sem_execucao, ['mudo']);
  assert.deepEqual(tipos.bucket_publico, ['publico']);
  assert.deepEqual(tipos.bucket_sem_policy, ['fechado']);
  // alerts: 0 linhas, nao citada no banco e sem .from() no codigo => orfa
  assert.deepEqual(inv.tabelas_orfas.lista, ['alerts']);
});

test('montarInventario: cron_falhando dispara exatamente no limiar (LIMIARES.taxaFalhaCronPct = 5%)', () => {
  const comAlerta = (pct) =>
    montarInventario(
      respostaMinima({
        cron: {
          jobs: [
            {
              nome: 'j',
              agenda: '*/5 * * * *',
              ativo: true,
              execucoes_24h: 10,
              taxa_falha_7d_pct: pct,
            },
          ],
          horas_paradas_7d: [],
          historico: { mais_de_7_dias: 0 },
        },
        storage: { buckets: [] },
      }),
      { cameras: { src: 1, edges: 0 }, alerts: { src: 1, edges: 0 } }
    ).alertas.some((a) => a.tipo === 'cron_falhando');
  assert.equal(comAlerta(4), false, '4% fica abaixo do limiar, nao deve alertar');
  assert.equal(comAlerta(5), true, '5% e o limiar exato (>=), deve alertar');
  assert.equal(comAlerta(6), true, '6% passa do limiar, deve alertar');
});

test('rodaTodoDia so aceita agenda que cobre todos os dias', () => {
  for (const a of ['*/5 * * * *', '0 3 * * *', '30 seconds', '0 0 1-31 1-12 0-6'])
    assert.equal(rodaTodoDia(a), true, a);
  for (const a of ['0 3 * * 1', '0 0 1 * *', '', null])
    assert.equal(rodaTodoDia(a), false, String(a));
});

test('compararEdges separa publicada sem codigo e codigo sem deploy', () => {
  const r = compararEdges(
    [
      {
        slug: 'a',
        version: 1,
        status: 'ACTIVE',
        verify_jwt: true,
        updated_at: '2026-01-01T00:00:00Z',
      },
    ],
    ['b']
  );
  assert.deepEqual(r.publicadas_sem_codigo_no_repo, ['a']);
  assert.deepEqual(r.no_repo_sem_deploy, ['b']);
  assert.equal(compararEdges(null, ['b']).publicadas, null);
});

test('PARECE_CREDENCIAL pega token e ignora texto comum', () => {
  assert.ok(PARECE_CREDENCIAL.test('Authorization: Bearer abcdefghijklmnopqrstuvwx'));
  assert.ok(PARECE_CREDENCIAL.test('sb_secret_abc'));
  assert.ok(!PARECE_CREDENCIAL.test('tabela cameras com 5 linhas'));
});

test('tabelasDosTipos le as tabelas dos tipos gerados deste repo', () => {
  const tabelas = tabelasDosTipos(RAIZ);
  assert.ok(tabelas.length > 50, `poucas tabelas: ${tabelas.length}`);
  assert.ok(tabelas.includes('cameras'));
  assert.deepEqual(tabelas, [...tabelas].sort());
});

test('contarUsoNoCodigo conta .from() de src e das edges', () => {
  const uso = contarUsoNoCodigo(RAIZ, ['cameras', 'tabela_que_nao_existe_xyz']);
  assert.ok(uso.cameras.src > 0, 'cameras deveria ter .from() em src/');
  assert.deepEqual(uso.tabela_que_nao_existe_xyz, { src: 0, edges: 0 });
});

test('semCarimbos ignora data e telemetria viva, mas nao mudanca estrutural', () => {
  const a = JSON.stringify({
    medido_em: 'x',
    cron: { jobs: [{ nome: 'j', taxa_falha_7d_pct: 9 }] },
  });
  const b = JSON.stringify({
    medido_em: 'y',
    cron: { jobs: [{ nome: 'j', taxa_falha_7d_pct: 40 }] },
  });
  const c = JSON.stringify({
    medido_em: 'y',
    cron: { jobs: [{ nome: 'outro', taxa_falha_7d_pct: 9 }] },
  });
  assert.equal(semCarimbos(a), semCarimbos(b));
  assert.notEqual(semCarimbos(a), semCarimbos(c));
  assert.equal(semCarimbos('nao e json'), 'nao e json');
  assert.equal(semCarimbos(null), null);
});

test('semCarimbos normaliza o texto de alertas cron_falhando e cron_parado', () => {
  // cron_falhando: só a porcentagem rola toda semana; o job na lista é o que importa.
  const fA = JSON.stringify({ alertas: [{ tipo: 'cron_falhando', detalhe: ['job (9% em 7d)'] }] });
  const fB = JSON.stringify({ alertas: [{ tipo: 'cron_falhando', detalhe: ['job (40% em 7d)'] }] });
  const fC = JSON.stringify({
    alertas: [{ tipo: 'cron_falhando', detalhe: ['outro (9% em 7d)'] }],
  });
  assert.equal(semCarimbos(fA), semCarimbos(fB));
  assert.notEqual(semCarimbos(fA), semCarimbos(fC));
  // cron_parado: a lista de horas é sempre ignorada; só o tipo aparecer/desaparecer importa.
  const pA = JSON.stringify({ alertas: [{ tipo: 'cron_parado', detalhe: ['2026-01-01T00:00Z'] }] });
  const pB = JSON.stringify({
    alertas: [{ tipo: 'cron_parado', detalhe: ['2026-02-02T03:00Z', '2026-02-02T04:00Z'] }],
  });
  assert.equal(semCarimbos(pA), semCarimbos(pB));
  const semAlerta = JSON.stringify({ alertas: [] });
  assert.notEqual(semCarimbos(pA), semCarimbos(semAlerta));
  // historico_cron_sem_limpeza segue a mesma regra (detalhe zerado).
  const hA = JSON.stringify({
    alertas: [{ tipo: 'historico_cron_sem_limpeza', detalhe: ['51000 linhas'] }],
  });
  const hB = JSON.stringify({
    alertas: [{ tipo: 'historico_cron_sem_limpeza', detalhe: ['52000 linhas'] }],
  });
  assert.equal(semCarimbos(hA), semCarimbos(hB));
  // alerta sem a forma esperada (sem `detalhe` array) passa direto, sem lançar.
  const semDetalhe = JSON.stringify({ alertas: [{ tipo: 'whatsapp_sem_conexao_padrao' }] });
  assert.doesNotThrow(() => semCarimbos(semDetalhe));
});

test('semCarimbos ignora so linhas/bytes dentro de cron.historico, nao em tabelas[]', () => {
  const a = JSON.stringify({ cron: { historico: { linhas: 100, bytes: 200, mais_antigo: 'x' } } });
  const b = JSON.stringify({ cron: { historico: { linhas: 999, bytes: 888, mais_antigo: 'x' } } });
  assert.equal(semCarimbos(a), semCarimbos(b));
  // Fora de cron.historico, linhas/bytes de uma tabela real continuam comparados normalmente.
  const t1 = JSON.stringify({ tabelas: [{ nome: 'x', linhas: 100, bytes: 200 }] });
  const t2 = JSON.stringify({ tabelas: [{ nome: 'x', linhas: 999, bytes: 200 }] });
  assert.notEqual(semCarimbos(t1), semCarimbos(t2));
});

test('mudou vê arquivo novo, apagado e mudanca de conteudo', () => {
  const antes = { 'a.json': '{"x":1,"gerado_em":"1"}' };
  const depois = { 'a.json': '{"x":1,"gerado_em":"2"}' };
  const ler = (m) => (f) => (f in m ? m[f] : null);
  assert.equal(mudou(['a.json'], ler(antes), ler(depois)), false);
  assert.equal(mudou(['a.json'], ler(antes), ler({ 'a.json': '{"x":2}' })), true);
  assert.equal(mudou(['a.json'], ler({}), ler(depois)), true);
  assert.equal(mudou(['a.json'], ler(antes), ler({})), true);
  assert.deepEqual(PADRAO, [
    'inventario/estado/banco.json',
    'inventario/estado/rotas.json',
    'inventario/estado/edges.json',
  ]);
});

test('extrairChamadas acha tabela, bucket, rpc e edge (inclusive por constante)', () => {
  // `const` de nivel de modulo (coluna zero): e o unico caso que constantesDeString resolve.
  const texto = `
const BUCKET = 'camera-snapshots';
const TABELA = 'cameras';
    await supabase.from('alerts').select('*');
    await supabase.from(TABELA).select('id');
    await supabase.storage.from(BUCKET).upload(p, f);
    await supabase.rpc('create_nvr_with_channels');
    await supabase.functions.invoke('camera-ptz-control/move');
    await fetch(\`\${url}/functions/v1/rtsp-preview\`);
    await fetch(\`\${url}/rest/v1/nvrs\`);
  `;
  const c = extrairChamadas(texto);
  assert.deepEqual([...new Set(c.tabelas)].sort(), ['alerts', 'cameras', 'nvrs']);
  assert.deepEqual([...new Set(c.buckets)], ['camera-snapshots']);
  assert.deepEqual([...new Set(c.rpcs)], ['create_nvr_with_channels']);
  assert.deepEqual([...new Set(c.edges)].sort(), ['camera-ptz-control', 'rtsp-preview']);
});

test('extrairImports e resolverImport seguem alias @/ e ignoram pacote externo', () => {
  const imports = extrairImports(
    "import { useCameras } from '@/hooks/useCameras';\nimport React from 'react';"
  );
  assert.deepEqual(
    imports.map((i) => i.especificador),
    ['@/hooks/useCameras', 'react']
  );
  assert.ok(imports[0].nomes.includes('useCameras'));
  const de = path.join(RAIZ, ARQUIVO_ROTAS);
  assert.equal(resolverImport(RAIZ, de, 'react'), null);
  assert.ok(
    String(resolverImport(RAIZ, de, '@/hooks/useCameras')).endsWith(
      path.join('src', 'hooks', 'useCameras.ts')
    )
  );
  assert.equal(resolverImport(RAIZ, de, '@/nao/existe/mesmo'), undefined);
});

test('lerUrls e lerMenu leem o App.tsx e o bottomNavData deste repo', () => {
  const urls = lerUrls(RAIZ);
  assert.ok(urls.length > 50, `poucas rotas: ${urls.length}`);
  const cameras = urls.find((u) => u.caminho === '/cameras');
  assert.equal(cameras.arquivo, 'src/pages/CamerasPage.tsx');
  assert.equal(cameras.protegida, true);
  assert.ok(urls.some((u) => u.redireciona === '/auth'));
  assert.equal(
    urls.filter((u) => u.componente && !u.arquivo && !u.redireciona).length,
    0,
    'toda rota com componente resolve o arquivo'
  );
  const menu = lerMenu(RAIZ);
  assert.equal(menu.cameras.caminho, '/cameras');
  assert.equal(menu.cameras.grupo, 'Monitor');
  assert.equal(menu.cameras.papel_minimo, null);
  assert.equal(menu.rules.papel_minimo, 'manager');
  assert.ok(Object.keys(menu).length > 10);
  assert.ok(fs.existsSync(path.join(RAIZ, ARQUIVO_MENU)));
});

test('lerMenu soma a sidebar lateral e nao so o menu inferior', () => {
  const menu = lerMenu(RAIZ);
  assert.ok(fs.existsSync(path.join(RAIZ, ARQUIVO_MENU_LATERAL)));
  // /planta-baixa so existe na sidebar e o item tem comentario entre `{` e `id`.
  assert.equal(menu['lateral:site-plan'].caminho, '/planta-baixa');
  assert.equal(menu['lateral:site-plan'].grupo, 'Gestão');
});

test('rotasComLinkInterno ve destino de <Link> e rotas condicionais ficam fora do menu', () => {
  const comLink = rotasComLinkInterno(RAIZ);
  assert.ok(comLink.has('/playback'), 'NvrDownloadsPage linka /playback');
  const urls = lerUrls(RAIZ);
  assert.equal(
    urls.find((u) => u.caminho === '/dev/loading-states').condicional,
    true,
    'rota sob DEV_ROUTES_ENABLED nao cobra item de menu'
  );
  assert.equal(urls.find((u) => u.caminho === '/dashboard').condicional, undefined);
});

test('lerUrls resolve lazy condicional em fixture isolada', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'inv-rotas-'));
  fs.mkdirSync(path.join(raiz, 'src/pages/dev'), { recursive: true });
  fs.mkdirSync(path.join(raiz, 'src/components/navigation'), { recursive: true });
  fs.writeFileSync(
    path.join(raiz, 'src/pages/dev/Harness.tsx'),
    'export default function H() { return null; }\n'
  );
  fs.writeFileSync(
    path.join(raiz, ARQUIVO_ROTAS),
    `
const Harness = import.meta.env.DEV
  ? lazy(() => import('@/pages/dev/Harness'))
  : null;
export default function App() {
  return (
    <Routes>
      <Route path="/__test/harness" element={<Harness />} />
    </Routes>
  );
}
`
  );
  const urls = lerUrls(raiz);
  assert.deepEqual(
    urls.map((u) => [u.caminho, u.arquivo]),
    [['/__test/harness', 'src/pages/dev/Harness.tsx']]
  );
  fs.rmSync(raiz, { recursive: true, force: true });
});

test('chamarApi consulta o projeto oficial e recusa outro sem autorizacao', async () => {
  const http = await import('node:http');
  let alvo;
  const servidor = http.createServer((req, res) => {
    alvo = req.url;
    res.setHeader('Content-Type', 'application/json');
    res.end('{"ok":true}');
  });
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
  const porta = servidor.address().port;
  const antigaApi = process.env.SUPABASE_API_URL;
  const antigoRef = process.env.SUPABASE_PROJECT_REF;
  const antigoPermitir = process.env.INVENTARIO_PERMITIR_OUTRO_PROJETO;
  try {
    process.env.SUPABASE_API_URL = `http://127.0.0.1:${porta}`;
    delete process.env.SUPABASE_PROJECT_REF;
    // O ambiente pode ter autorizado outro projeto; o teste quer a recusa padrao.
    delete process.env.INVENTARIO_PERMITIR_OUTRO_PROJETO;
    await chamarApi('/database/query/read-only', { method: 'POST' });
    assert.ok(
      alvo.includes(`/v1/projects/${PROJETO_OFICIAL}/database/query/read-only`),
      `alvo deveria ser o projeto oficial, era ${alvo}`
    );
    // Projeto diferente so passa com autorizacao explicita.
    process.env.SUPABASE_PROJECT_REF = 'outro-projeto-de-teste';
    await assert.rejects(
      () => chamarApi('/functions'),
      /outro-projeto-de-teste nao e o banco oficial/
    );
    process.env.INVENTARIO_PERMITIR_OUTRO_PROJETO = '1';
    await chamarApi('/functions');
    assert.ok(alvo.includes('/projects/outro-projeto-de-teste/functions'), `alvo: ${alvo}`);
  } finally {
    if (antigaApi === undefined) delete process.env.SUPABASE_API_URL;
    else process.env.SUPABASE_API_URL = antigaApi;
    if (antigoRef === undefined) delete process.env.SUPABASE_PROJECT_REF;
    else process.env.SUPABASE_PROJECT_REF = antigoRef;
    if (antigoPermitir === undefined) delete process.env.INVENTARIO_PERMITIR_OUTRO_PROJETO;
    else process.env.INVENTARIO_PERMITIR_OUTRO_PROJETO = antigoPermitir;
    servidor.close();
  }
});

test('lerUrls ignora <Route> dentro de comentario JSX', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'inv-rotas-comentario-'));
  fs.mkdirSync(path.join(raiz, 'src'), { recursive: true });
  fs.writeFileSync(
    path.join(raiz, ARQUIVO_ROTAS),
    `
export default function App() {
  return (
    <Routes>
      {/* <Route path="/desativada" element={<Velha />} /> */}
      <Route path="/viva" element={<Nova />} />
    </Routes>
  );
}
`
  );
  const urls = lerUrls(raiz);
  assert.deepEqual(
    urls.map((u) => u.caminho),
    ['/viva']
  );
  fs.rmSync(raiz, { recursive: true, force: true });
});
