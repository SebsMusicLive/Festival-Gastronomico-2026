import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  Object.assign(process.env, env);

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'local-api-runner',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (!req.url?.startsWith('/api/')) return next();

            try {
              const pathname = req.url.split('?')[0];
              const mod = await server.ssrLoadModule(`.${pathname}.ts`);
              const fullUrl = `http://${req.headers.host}${req.url}`;

              const chunks: Buffer[] = [];
              for await (const chunk of req) {
                chunks.push(Buffer.from(chunk));
              }
              const body = chunks.length > 0 ? Buffer.concat(chunks) : undefined;

              const webReq = new Request(fullUrl, {
                method: req.method,
                headers: req.headers as Record<string, string>,
                body: req.method !== 'GET' && req.method !== 'HEAD' ? body : undefined,
              });

              const webRes: Response = await mod.default(webReq);
              res.statusCode = webRes.status;
              webRes.headers.forEach((val, key) => res.setHeader(key, val));
              res.end(await webRes.text());
            } catch (err) {
              console.error('Error en API local:', err);
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Error ejecutando el endpoint local' }));
            }
          });
        },
      },
    ],
  };
});