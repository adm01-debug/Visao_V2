/**
 * O export tinha três furos, todos alimentados por dado que o usuário digita
 * (nome de câmera, mensagem de alerta, nome de pessoa) e alcançados de 5 pontos
 * da UI, inclusive o dashboard:
 *
 * 1. XSS no PDF — título, rótulos e toda célula iam crus para uma template
 *    string entregue por `printWindow.document.write`.
 * 2. XSS por quebra de atributo — `class="severity-${valor}"` recebia o valor cru.
 * 3. Injeção de fórmula no CSV — célula começando com = + - @ é executada como
 *    fórmula por Excel e Google Sheets (CWE-1236).
 */
import { describe, it, expect } from 'vitest';
import {
  celulaCsv,
  classeDaCelula,
  escaparHtml,
  montarCsv,
  montarHtmlDeImpressao,
  protegerContraFormula,
} from '@/lib/exportUtils';

const PAYLOADS_XSS = [
  '<img src=x onerror=alert(1)>',
  '<script>alert(1)</script>',
  '<svg onload=alert(1)>',
  '" onmouseover="alert(1)',
  "'><script>alert(1)</script>",
];

const PAYLOADS_FORMULA = [
  '=HYPERLINK("http://mau/","clique")',
  '+1+1',
  '-1+1',
  '@SUM(A1:A9)',
  "=cmd|' /c calc'!A1",
];

describe('escaparHtml', () => {
  it('escapa os cinco metacaracteres', () => {
    expect(escaparHtml('&<>"\'')).toBe('&amp;&lt;&gt;&quot;&#39;');
  });

  it('trata null e undefined como vazio', () => {
    expect(escaparHtml(null)).toBe('');
    expect(escaparHtml(undefined)).toBe('');
  });

  it.each(PAYLOADS_XSS)('neutraliza %s', (payload) => {
    const saida = escaparHtml(payload);
    expect(saida).not.toContain('<');
    expect(saida).not.toContain('>');
    expect(saida).not.toContain('"');
  });
});

describe('classeDaCelula', () => {
  it('aceita só os valores conhecidos', () => {
    expect(classeDaCelula('severity', 'critical')).toBe('severity-critical');
    expect(classeDaCelula('status', 'online')).toBe('status-online');
  });

  it('devolve classe vazia para valor fora da lista branca', () => {
    expect(classeDaCelula('severity', '" onmouseover="alert(1)')).toBe('');
    expect(classeDaCelula('status', '<script>')).toBe('');
    expect(classeDaCelula('severity', 'inexistente')).toBe('');
  });

  it('não gera classe para chave que não é severity nem status', () => {
    expect(classeDaCelula('name', 'online')).toBe('');
  });
});

describe('protegerContraFormula', () => {
  it.each(PAYLOADS_FORMULA)('prefixa %s com apóstrofo', (payload) => {
    expect(protegerContraFormula(payload)).toBe(`'${payload}`);
  });

  it('não mexe em texto comum', () => {
    expect(protegerContraFormula('Portaria Principal')).toBe('Portaria Principal');
    expect(protegerContraFormula('1+1')).toBe('1+1');
  });

  // A primeira versão deste guard prefixava TODO valor começando com = + - @,
  // e isso era largo demais: número negativo e o placeholder '-' não são
  // fórmula, e virar texto faz a coluna perder alinhamento, soma e ordenação.
  it.each(['-5', '-5.5', '-5,5', '+5', '+10', '-0', '42'])(
    'número puro %s não ganha apóstrofo',
    (valor) => {
      expect(protegerContraFormula(valor)).toBe(valor);
    }
  );

  it.each(['-5', '-5.5', '+5', '+10', '-0', '42'])(
    'número puro %s sai cru na célula do CSV',
    (valor) => {
      expect(celulaCsv(valor)).toBe(valor);
    }
  );

  it('decimal com vírgula é citado pelo CSV, mas sem apóstrofo dentro', () => {
    // A vírgula é separador de campo, então o quote é obrigatório — e correto.
    expect(celulaCsv('-5,5')).toBe('"-5,5"');
    expect(celulaCsv('-5,5')).not.toContain("'");
  });

  it.each(['-', '+'])('placeholder %s de "sem valor" continua texto cru', (valor) => {
    expect(protegerContraFormula(valor)).toBe(valor);
    expect(celulaCsv(valor)).toBe(valor);
  });

  it('o número negativo vindo como number também passa intacto', () => {
    expect(celulaCsv(-5)).toBe('-5');
    expect(celulaCsv(-5.5)).toBe('-5.5');
  });

  it('mas expressão que começa com sinal AINDA é neutralizada', () => {
    expect(protegerContraFormula('-1+1')).toBe("'-1+1");
    expect(protegerContraFormula('+1+1')).toBe("'+1+1");
    expect(protegerContraFormula('-2*3')).toBe("'-2*3");
  });

  it('telefone com + continua neutralizado: o Excel tenta avaliar e erra', () => {
    expect(protegerContraFormula('+55 11 99999-0000')).toBe("'+55 11 99999-0000");
  });
});

describe('celulaCsv', () => {
  it('cita valor com vírgula, aspas ou quebra de linha', () => {
    expect(celulaCsv('a,b')).toBe('"a,b"');
    expect(celulaCsv('diz "oi"')).toBe('"diz ""oi"""');
    expect(celulaCsv('linha1\nlinha2')).toBe('"linha1\nlinha2"');
  });

  it('protege de fórmula ANTES de citar — citar sozinho não impede a avaliação', () => {
    expect(celulaCsv('=1+1,x')).toBe('"\'=1+1,x"');
  });

  it('devolve vazio para null e undefined', () => {
    expect(celulaCsv(null)).toBe('');
    expect(celulaCsv(undefined)).toBe('');
  });
});

describe('montarCsv — regressão apontada na revisão adversarial', () => {
  // NvrDetailPage.tsx:445 monta `channel_number: c.channel_number ?? '-'`, e a
  // primeira versão do guard transformava a linha em `'-,Cam 1`.
  it('a linha de canal de NVR sem número não ganha apóstrofo', () => {
    const csv = montarCsv(
      [{ channel_number: '-', name: 'Cam 1' }],
      ['channel_number', 'name'],
      ['Canal', 'Nome']
    );
    expect(csv.split('\n')[1]).toBe('-,Cam 1');
  });

  it('confiança ausente exportada como "-" não ganha apóstrofo', () => {
    const csv = montarCsv([{ confidence: '-' }], ['confidence'], ['Confiança']);
    expect(csv.split('\n')[1]).toBe('-');
  });
});

describe('montarCsv', () => {
  it('neutraliza fórmula em célula e em cabeçalho', () => {
    const csv = montarCsv([{ name: '=HYPERLINK("http://mau/","x")' }], ['name'], ['=Nome']);
    const [cabecalho, linha] = csv.split('\n');
    expect(cabecalho).toBe("'=Nome");
    // O valor tem aspas e virgula, entao e citado; o apostrofo fica DENTRO das
    // aspas, que e onde a planilha le o conteudo da celula.
    expect(linha).toBe('"\'=HYPERLINK(""http://mau/"",""x"")"');
  });

  it('não quebra a estrutura com aspas no dado', () => {
    const csv = montarCsv([{ a: 'x"y', b: 'z' }], ['a', 'b'], ['A', 'B']);
    expect(csv.split('\n')[1]).toBe('"x""y",z');
  });
});

describe('montarHtmlDeImpressao', () => {
  it('devolve vazio sem dados', () => {
    expect(montarHtmlDeImpressao([], 'Titulo')).toBe('');
  });

  // A assercao que importa nao e textual: o payload escapado contem
  // legitimamente o texto "onerror=" dentro de &lt;img ... &gt;, inerte. O que
  // precisa ser verdade e que o payload nao vire MARKUP. Entao parseia e olha a
  // arvore.
  it.each(PAYLOADS_XSS)('não deixa o payload %s virar markup no corpo', (payload) => {
    const html = montarHtmlDeImpressao([{ name: payload, location: 'x' }], 'Relatório', [
      { key: 'name', label: 'Nome' },
      { key: 'location', label: 'Local' },
    ]);
    const doc = new DOMParser().parseFromString(html, 'text/html');

    // Nenhuma tag injetada pelo payload.
    expect(doc.querySelectorAll('script, img, svg, iframe, object, embed')).toHaveLength(0);

    // Nenhum atributo de evento em elemento nenhum.
    for (const el of Array.from(doc.querySelectorAll('*'))) {
      for (const attr of Array.from(el.attributes)) {
        expect(attr.name.toLowerCase().startsWith('on'), `${el.tagName}[${attr.name}]`).toBe(false);
      }
    }

    // E o payload chegou como TEXTO, inteiro, na celula.
    const celulas = Array.from(doc.querySelectorAll('td')).map((td) => td.textContent);
    expect(celulas).toContain(payload);
  });

  it.each(PAYLOADS_XSS)('não deixa o payload %s executável no título', (payload) => {
    const html = montarHtmlDeImpressao([{ a: 'x' }], payload, [{ key: 'a', label: 'A' }]);
    expect(html).not.toContain(payload);
  });

  it('não deixa o payload executável no rótulo do cabeçalho', () => {
    const html = montarHtmlDeImpressao([{ a: 'x' }], 'T', [
      { key: 'a', label: '<img src=x onerror=alert(1)>' },
    ]);
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x');
  });

  it('não permite quebra do atributo class pela severidade', () => {
    const html = montarHtmlDeImpressao([{ severity: '" onmouseover="alert(1)' }], 'T', [
      { key: 'severity', label: 'Sev' },
    ]);
    const td = new DOMParser().parseFromString(html, 'text/html').querySelector('td');
    expect(td?.getAttribute('class')).toBe('');
    expect(td?.getAttributeNames()).toEqual(['class']);
    expect(td?.textContent).toBe('" onmouseover="alert(1)');
  });

  it('mantém a classe legítima de severidade e status', () => {
    const html = montarHtmlDeImpressao([{ severity: 'critical', status: 'online' }], 'T', [
      { key: 'severity', label: 'Sev' },
      { key: 'status', label: 'Status' },
    ]);
    expect(html).toContain('class="severity-critical"');
    expect(html).toContain('class="status-online"');
  });
});
