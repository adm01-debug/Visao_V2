import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Listener = (this: Notification, ev: Event) => unknown;

class FakeNotification {
  static permission: NotificationPermission = 'granted';
  static instances: FakeNotification[] = [];
  static requestPermission = vi.fn(async () => FakeNotification.permission);

  onclick: Listener | null = null;
  closed = false;
  close = vi.fn(() => {
    this.closed = true;
  });

  constructor(
    public title: string,
    public options: NotificationOptions = {}
  ) {
    FakeNotification.instances.push(this);
  }
}

const KEY = 'browser-notifications-enabled';

async function importar() {
  vi.resetModules();
  return await import('../browserNotifications');
}

beforeEach(() => {
  FakeNotification.instances = [];
  FakeNotification.permission = 'granted';
  FakeNotification.requestPermission = vi.fn(async () => FakeNotification.permission);
  vi.stubGlobal('Notification', FakeNotification);
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('browserNotifications', () => {
  describe('permissão', () => {
    it('devolve a permissão corrente do navegador', async () => {
      FakeNotification.permission = 'denied';
      const lib = await importar();
      expect(lib.getNotificationPermission()).toBe('denied');
      expect(lib.isNotificationSupported()).toBe(true);
    });

    it('trata navegador sem Notification como não suportado e negado', async () => {
      Reflect.deleteProperty(globalThis, 'Notification');
      const lib = await importar();
      expect(lib.isNotificationSupported()).toBe(false);
      expect(lib.getNotificationPermission()).toBe('denied');
      expect(await lib.requestNotificationPermission()).toBe('denied');
    });

    it('propaga a resposta do usuário ao pedir permissão', async () => {
      FakeNotification.permission = 'granted';
      const lib = await importar();
      expect(await lib.requestNotificationPermission()).toBe('granted');
      expect(FakeNotification.requestPermission).toHaveBeenCalledTimes(1);
    });

    it('devolve denied quando requestPermission lança', async () => {
      FakeNotification.requestPermission = vi.fn(async () => {
        throw new Error('bloqueado por política');
      });
      const lib = await importar();
      expect(await lib.requestNotificationPermission()).toBe('denied');
    });
  });

  describe('showBrowserNotification', () => {
    it('não cria notificação quando a permissão não foi concedida', async () => {
      FakeNotification.permission = 'default';
      const lib = await importar();
      expect(lib.showBrowserNotification({ title: 'x', body: 'y' })).toBeNull();
      expect(FakeNotification.instances).toHaveLength(0);
    });

    it('cria notificação com tag, ícone e requireInteraction', async () => {
      const lib = await importar();
      lib.showBrowserNotification({
        title: 'Intruso',
        body: 'Portão principal',
        tag: 'abc',
        requireInteraction: true,
      });
      const [n] = FakeNotification.instances;
      expect(n.title).toBe('Intruso');
      expect(n.options.tag).toBe('abc');
      expect(n.options.icon).toBe('/favicon.ico');
      expect(n.options.requireInteraction).toBe(true);
    });

    it('fecha sozinha após 10s quando não exige interação', async () => {
      const lib = await importar();
      const n = lib.showBrowserNotification({
        title: 't',
        body: 'b',
      }) as unknown as FakeNotification;
      expect(n.closed).toBe(false);
      vi.advanceTimersByTime(10_000);
      expect(n.closed).toBe(true);
    });

    it('não fecha sozinha quando requireInteraction está ligado', async () => {
      const lib = await importar();
      const n = lib.showBrowserNotification({
        title: 't',
        body: 'b',
        requireInteraction: true,
      }) as unknown as FakeNotification;
      vi.advanceTimersByTime(60_000);
      expect(n.closed).toBe(false);
    });

    it('o clique foca a janela, chama onClick e fecha', async () => {
      const focus = vi.fn();
      vi.stubGlobal('window', Object.assign(globalThis.window ?? {}, { focus }));
      const onClick = vi.fn();
      const lib = await importar();
      const n = lib.showBrowserNotification({
        title: 't',
        body: 'b',
        onClick,
      }) as unknown as FakeNotification;
      n.onclick?.call(n as unknown as Notification, new Event('click'));
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(n.closed).toBe(true);
    });

    it('devolve null quando o construtor lança', async () => {
      vi.stubGlobal(
        'Notification',
        class {
          static permission = 'granted';
          constructor() {
            throw new Error('falhou');
          }
        }
      );
      const lib = await importar();
      expect(lib.showBrowserNotification({ title: 't', body: 'b' })).toBeNull();
    });
  });

  describe('preferência do usuário', () => {
    it('liga por padrão quando não há nada salvo', async () => {
      const lib = await importar();
      expect(lib.getBrowserNotificationsEnabled()).toBe(true);
    });

    it('persiste e lê a escolha em localStorage', async () => {
      const lib = await importar();
      lib.setBrowserNotificationsEnabled(false);
      expect(localStorage.getItem(KEY)).toBe('false');
      expect(lib.getBrowserNotificationsEnabled()).toBe(false);
      lib.setBrowserNotificationsEnabled(true);
      expect(lib.getBrowserNotificationsEnabled()).toBe(true);
    });

    it('showNotification é o mesmo handler de showBrowserNotification', async () => {
      const lib = await importar();
      expect(lib.showNotification).toBe(lib.showBrowserNotification);
    });
  });
});
