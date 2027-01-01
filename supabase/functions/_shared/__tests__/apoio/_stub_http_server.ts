export function serve(
  handler: (req: Request) => Response | Promise<Response>,
  _options: unknown = {}
) {
  const g = globalThis as unknown as { __e115_handlers?: unknown[] };
  g.__e115_handlers ??= [];
  g.__e115_handlers.push(handler);
  return {
    finished: Promise.resolve(),
    close() {},
    shutdown: async () => {},
    ref() {},
    unref() {},
  };
}
