export function serve(handler: (req: Request) => Response | Promise<Response>, _options: unknown = {}) {
  (globalThis as any).__e115_handlers.push(handler);
  return { finished: Promise.resolve(), close() {}, shutdown: async () => {}, ref() {}, unref() {} };
}
