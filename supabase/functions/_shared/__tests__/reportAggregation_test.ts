import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  destaquesDoRelatorio,
  normalizarJanela,
  resumirAlertas,
  resumirCameras,
  resumirEntregas,
  rotuloPeriodo,
} from '../reportAggregation.ts';

Deno.test('normalizarJanela usa 24h quando o valor nao existe', () => {
  assertEquals(normalizarJanela(undefined), 24);
  assertEquals(normalizarJanela(null), 24);
  assertEquals(normalizarJanela('abc'), 24);
});

Deno.test('normalizarJanela respeita os limites de 1h a 168h', () => {
  assertEquals(normalizarJanela(0), 1);
  assertEquals(normalizarJanela(-5), 1);
  assertEquals(normalizarJanela(48), 48);
  assertEquals(normalizarJanela(999), 168);
  assertEquals(normalizarJanela('12'), 12);
});

Deno.test('rotuloPeriodo fala em horas', () => {
  assertEquals(rotuloPeriodo(24), 'ultimas 24 horas');
  assertEquals(rotuloPeriodo(6), 'ultimas 6 horas');
});

Deno.test('resumirCameras conta online e trata estado desconhecido como fora', () => {
  assertEquals(resumirCameras(['online', 'online', 'offline', 'unknown']), {
    total: 4,
    online: 2,
    offline: 2,
  });
  assertEquals(resumirCameras([]), { total: 0, online: 0, offline: 0 });
});

Deno.test('resumirEntregas separa enviado, falha e fila', () => {
  assertEquals(resumirEntregas(['delivered', 'delivered', 'failed', 'pending', 'claimed']), {
    sent: 2,
    failed: 1,
    pending: 2,
  });
});

Deno.test('resumirAlertas agrupa por severidade e trata nulo como medium', () => {
  assertEquals(resumirAlertas(['critical', 'critical', null, 'LOW']), {
    total: 4,
    bySeverity: { critical: 2, medium: 1, low: 1 },
  });
});

Deno.test('destaquesDoRelatorio so lista o que esta fora do normal', () => {
  assertEquals(
    destaquesDoRelatorio({ cameras: resumirCameras([]), entregas: resumirEntregas([]) }),
    []
  );
  assertEquals(
    destaquesDoRelatorio({
      cameras: resumirCameras(['online', 'offline']),
      entregas: resumirEntregas(['failed', 'pending']),
    }),
    [
      '1 camera(s) fora do ar neste momento',
      '1 entrega(s) de central falharam na janela',
      '1 evento(s) de central ainda na fila',
    ]
  );
});
