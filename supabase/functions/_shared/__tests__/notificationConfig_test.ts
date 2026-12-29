import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { dentroDaJanela } from '../notificationWindow.ts';
import {
  agendaDe,
  severidadeAceita,
  unificarConfigs,
  type LinhaDeConfig,
} from '../notificationConfig.ts';

const principal: LinhaDeConfig = {
  id: 'p1',
  name: 'Avisos gerais',
  channels: ['email', 'push'],
  email_recipients: ['dono@exemplo.com'],
  severity_filter: ['high', 'critical'],
  cooldown_minutes: 15,
  schedule_enabled: true,
  schedule_start_time: '08:00',
  schedule_end_time: '18:00',
  schedule_days: [1, 2, 3, 4, 5],
  updated_at: '2026-12-01T10:00:00Z',
};

const telegram: LinhaDeConfig = {
  id: 't1',
  name: 'Telegram',
  channels: ['telegram'],
  severity_filter: ['blacklist', 'critical', 'high'],
  updated_at: '2026-12-20T10:00:00Z',
};

Deno.test('E054: zero linhas nao inventa canal', () => {
  const c = unificarConfigs([]);
  assertEquals(c.channels, []);
  assertEquals(c.linhas, 0);
  // Sem linha nao ha silencio a aplicar: a agenda vazia nao bloqueia nada.
  assertEquals(dentroDaJanela(agendaDe(c)), true);
});

Deno.test('E054: uma linha mantem os proprios campos', () => {
  const c = unificarConfigs([principal]);
  assertEquals(c.channels, ['email', 'push']);
  assertEquals(c.cooldown_minutes, 15);
  assertEquals(c.schedule_start_time, '08:00');
});

Deno.test('E054: duas linhas deixam de virar "sem configuracao" e juntam os canais', () => {
  const c = unificarConfigs([principal, telegram]);
  assertEquals(c.channels.includes('telegram'), true);
  assertEquals(c.channels.includes('email'), true);
  assertEquals(c.linhas, 2);
});

Deno.test('E054: a linha do Telegram nao zera janela nem cooldown', () => {
  const c = unificarConfigs([telegram, principal]);
  assertEquals(c.schedule_enabled, true);
  assertEquals(c.schedule_start_time, '08:00');
  assertEquals(c.schedule_end_time, '18:00');
  assertEquals(c.cooldown_minutes, 15);
});

Deno.test('E054: janela fora do horario bloqueia aviso mesmo com 2 linhas', () => {
  const c = unificarConfigs([principal, telegram]);
  const quartaAsTres = new Date('2026-12-30T06:00:00Z'); // 03:00 BRT, quarta
  assertEquals(dentroDaJanela(agendaDe(c), quartaAsTres), false);
  const quartaAsDez = new Date('2026-12-30T13:00:00Z'); // 10:00 BRT, quarta
  assertEquals(dentroDaJanela(agendaDe(c), quartaAsDez), true);
});

Deno.test('E054: filtro de severidade soma as linhas e nao descarta aviso valido', () => {
  const soPrincipal = unificarConfigs([principal]);
  assertEquals(severidadeAceita(soPrincipal, 'high'), true);
  assertEquals(severidadeAceita(soPrincipal, 'low'), false);
  const duas = unificarConfigs([principal, telegram]);
  assertEquals(severidadeAceita(duas, 'blacklist'), true);
  assertEquals(severidadeAceita(duas, 'low'), false);
});

Deno.test('E054: canal desconhecido nao entra na junção', () => {
  const c = unificarConfigs([{ ...principal, channels: ['email', 'fax'] }]);
  assertEquals(c.channels, ['email']);
});
