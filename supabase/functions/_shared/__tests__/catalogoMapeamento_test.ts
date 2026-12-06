import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  mapearProduto,
  mapearTecnica,
  normalizarInteiro,
  normalizarListaDeTexto,
  normalizarPreco,
  placarDeSync,
} from '../catalogoMapeamento.ts';

const UUID = '000bc004-39da-4cab-a70a-5c5e1ef1cb1b';

Deno.test('normalizarListaDeTexto: array de objetos pega a url, nao [object Object]', () => {
  const saida = normalizarListaDeTexto(
    [{ url: 'https://x/a.jpg' }, { publicUrl: 'https://x/b.jpg' }],
    ['url', 'publicUrl']
  );
  assertEquals(saida, ['https://x/a.jpg', 'https://x/b.jpg']);
});

Deno.test('normalizarListaDeTexto: cores em array de objetos usam name', () => {
  const saida = normalizarListaDeTexto([{ name: 'Azul' }, { name: 'Preto' }], ['name']);
  assertEquals(saida, ['Azul', 'Preto']);
});

Deno.test('normalizarListaDeTexto: string com JSON vira lista', () => {
  assertEquals(normalizarListaDeTexto('["A","B"]', ['name']), ['A', 'B']);
});

Deno.test('normalizarListaDeTexto: nao repete e descarta vazio', () => {
  assertEquals(normalizarListaDeTexto(['A', ' A ', '', 'B'], ['name']), ['A', 'B']);
});

Deno.test('normalizarListaDeTexto: valor nao-lista vira lista vazia', () => {
  assertEquals(normalizarListaDeTexto({ a: 1 }, ['name']), []);
  assertEquals(normalizarListaDeTexto(null, ['name']), []);
});

Deno.test('normalizarPreco aceita virgula decimal e descarta moeda', () => {
  assertEquals(normalizarPreco('R$ 12,50'), 12.5);
  assertEquals(normalizarPreco('1.234,56'), 1234.56);
  assertEquals(normalizarPreco(9.9), 9.9);
});

Deno.test('normalizarPreco recusa negativo e lixo', () => {
  assertEquals(normalizarPreco(-1), null);
  assertEquals(normalizarPreco('abc'), null);
  assertEquals(normalizarPreco(null), null);
});

Deno.test('normalizarInteiro descarta fracao e texto invalido', () => {
  assertEquals(normalizarInteiro('7'), 7);
  assertEquals(normalizarInteiro(7.9), 7);
  assertEquals(normalizarInteiro('x'), null);
});

Deno.test('mapearProduto: recusa linha sem id UUID ou sem nome', () => {
  assertEquals(mapearProduto({ id: 'nao-uuid', name: 'Caneca' }), null);
  assertEquals(mapearProduto({ id: UUID, name: '   ' }), null);
});

Deno.test('mapearProduto: a imagem principal abre a galeria sem duplicar', () => {
  const p = mapearProduto({
    id: UUID,
    name: 'Caneca',
    primary_image_url: 'https://x/a.jpg',
    images: ['https://x/a.jpg', 'https://x/b.jpg'],
  });
  assertEquals(p?.imagem_principal, 'https://x/a.jpg');
  assertEquals(p?.imagens, ['https://x/a.jpg', 'https://x/b.jpg']);
});

Deno.test('mapearProduto: produto excluido na origem nunca fica ativo', () => {
  const p = mapearProduto({ id: UUID, name: 'Caneca', is_active: true, is_deleted: true });
  assertEquals(p?.ativo, false);
});

Deno.test('mapearProduto: categoria principal tem prioridade sobre a simples', () => {
  const alt = '11111111-2222-3333-4444-555555555555';
  const p = mapearProduto({ id: UUID, name: 'Caneca', category_id: alt, main_category_id: UUID });
  assertEquals(p?.categoria_id_externo, UUID);
});

Deno.test('mapearProduto: descricao curta prefere short_description', () => {
  const p = mapearProduto({
    id: UUID,
    name: 'Caneca',
    short_description: 'Curta',
    description: 'Longa',
  });
  assertEquals(p?.descricao_curta, 'Curta');
});

Deno.test('mapearProduto: permite_personalizacao so com true explicito', () => {
  assertEquals(mapearProduto({ id: UUID, name: 'X' })?.permite_personalizacao, false);
  assertEquals(
    mapearProduto({ id: UUID, name: 'X', allows_personalization: true })?.permite_personalizacao,
    true
  );
});

Deno.test('mapearTecnica: sem codigo ou sem nome nao espelha', () => {
  assertEquals(mapearTecnica({ nome: 'Laser' }), null);
  assertEquals(mapearTecnica({ codigo: 'LASER' }), null);
});

Deno.test('mapearTecnica: preserva ordem e inatividade', () => {
  const t = mapearTecnica({ codigo: 'LASER', nome: 'Laser', ordem_exibicao: 3, ativo: false });
  assertEquals(t?.ordem_exibicao, 3);
  assertEquals(t?.ativo, false);
});

Deno.test('placarDeSync: nada gravado com erro e falha total', () => {
  const r = placarDeSync({
    lidos: 0,
    gravados: 0,
    ausentes: 0,
    erro: 'timeout',
    leituraCompleta: false,
  });
  assertEquals(r.status, 'falhou');
});

Deno.test('placarDeSync: leitura incompleta e parcial e nao marca ausentes', () => {
  const r = placarDeSync({
    lidos: 500,
    gravados: 500,
    ausentes: 40,
    erro: null,
    leituraCompleta: false,
  });
  assertEquals(r.status, 'parcial');
  assertEquals(r.ausentes, 0);
});

Deno.test('placarDeSync: ciclo completo e ok com ausentes', () => {
  const r = placarDeSync({
    lidos: 8481,
    gravados: 8481,
    ausentes: 3,
    erro: null,
    leituraCompleta: true,
  });
  assertEquals(r.status, 'ok');
  assertEquals(r.ausentes, 3);
});
