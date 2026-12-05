import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.M3_HYDRATION_PORT ?? 4252);
const vite = await createViteServer({
  root,
  configFile: false,
  appType: 'custom',
  server: { middlewareMode: true },
  resolve: { dedupe: ['react', 'react-dom'] },
  ssr: {
    noExternal: ['@m3-ui/ui', '@m3-ui/tokens', '@material/material-color-utilities'],
  },
});

const server = createServer((request, response) => {
  if (new URL(request.url, 'http://localhost').pathname !== '/') {
    vite.middlewares(request, response, () => {
      response.writeHead(404).end();
    });
    return;
  }

  void (async () => {
    try {
      const scenario = new URL(request.url, 'http://localhost').searchParams.get('scenario') ?? 'owned';
      const { render } = await vite.ssrLoadModule('/server-entry.tsx');
      const markup = render(scenario);
      const html = await vite.transformIndexHtml(request.url, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Public hydration contracts</title></head>
<body><div id="external-theme-host" data-m3-theme data-theme="dark" style="--primary:rebeccapurple"></div>
<div id="root">${markup}</div><script type="module" src="/client.tsx"></script></body></html>`);
      response.writeHead(200, { 'Content-Type': 'text/html' }).end(html);
    } catch (error) {
      vite.ssrFixStacktrace(error);
      console.error(error);
      response.writeHead(500).end(error.message);
    }
  })();
});
server.listen(port, '127.0.0.1', () => console.log(`Hydration fixtures: http://127.0.0.1:${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    void vite.close().then(() => server.close(() => process.exit(0)));
  });
}
