import express, {
    type Request as ExpressRequest,
    type Response as ExpressResponse,
} from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import festivalDataHandler from './api/festival-data';
import voteHandler from './api/vote';
import commentsHandler from './api/comments';
import sendCodeHandler from './api/auth/send-code';
import verifyCodeHandler from './api/auth/verify-code';

type WebHandler = (
    req: globalThis.Request
) => Promise<globalThis.Response> | globalThis.Response;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = Number(process.env.PORT) || 3000;
const distPath = path.join(__dirname, 'dist');

app.set('trust proxy', 1);

// Health check para Render
app.get('/health', (_req: ExpressRequest, res: ExpressResponse) => {
    res.status(200).json({ ok: true });
});

// Adaptador Express (req, res) <-> Web Fetch API (Request -> Response)
const wrap =
    (handler: WebHandler) => async (req: ExpressRequest, res: ExpressResponse) => {
        try {
            const host = req.get('host') || `localhost:${port}`;
            const fullUrl = new URL(
                req.originalUrl,
                `${req.protocol}://${host}`
            ).toString();

            const headers = new Headers();
            for (const [key, value] of Object.entries(req.headers)) {
                if (value === undefined) continue;
                const lower = key.toLowerCase();
                if (
                    lower === 'host' ||
                    lower === 'content-length' ||
                    lower === 'transfer-encoding' ||
                    lower === 'connection'
                ) {
                    continue;
                }
                if (Array.isArray(value)) {
                    for (const item of value) headers.append(key, item);
                } else {
                    headers.append(key, value);
                }
            }

            const method = req.method.toUpperCase();
            let body: string | undefined;
            if (method !== 'GET' && method !== 'HEAD') {
                const chunks: Buffer[] = [];
                for await (const chunk of req) {
                    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
                }
                if (chunks.length > 0) {
                    body = Buffer.concat(chunks).toString('utf-8');
                }
            }

            const webReq = new globalThis.Request(fullUrl, {
                method,
                headers,
                body,
            });

            const webRes = await handler(webReq);

            res.status(webRes.status);

            if (typeof webRes.headers.getSetCookie === 'function') {
                const cookies = webRes.headers.getSetCookie();
                if (cookies.length > 0) {
                    res.setHeader('set-cookie', cookies);
                }
            }

            webRes.headers.forEach((value, key) => {
                const lower = key.toLowerCase();
                if (
                    lower === 'set-cookie' ||
                    lower === 'content-length' ||
                    lower === 'transfer-encoding'
                ) {
                    return;
                }
                res.setHeader(key, value);
            });

            if (webRes.status === 204 || webRes.status === 304 || !webRes.body) {
                res.end();
                return;
            }

            const buffer = Buffer.from(await webRes.arrayBuffer());
            res.end(buffer);
        } catch (err) {
            console.error(`Error en ${req.originalUrl}:`, err);
            if (!res.headersSent) {
                res.status(500).json({ error: 'Error interno del servidor' });
            }
        }
    };

app.all('/api/festival-data', wrap(festivalDataHandler));
app.all('/api/vote', wrap(voteHandler));
app.all('/api/comments', wrap(commentsHandler));
app.all('/api/auth/send-code', wrap(sendCodeHandler));
app.all('/api/auth/verify-code', wrap(verifyCodeHandler));

// Frontend compilado por Vite
app.use(express.static(distPath));

// Fallback SPA compatible tanto con Express 4 como con Express 5
app.use((req: ExpressRequest, res: ExpressResponse) => {
    if (req.path.startsWith('/api/') || req.method !== 'GET') {
        return res.status(404).json({ error: 'Ruta no encontrada' });
    }
    return res.sendFile(path.join(distPath, 'index.html'));
});

const server = app.listen(port, '0.0.0.0', () => {
    console.log(`Servidor corriendo en http://0.0.0.0:${port}`);
});

// Cierre limpio en redespliegues de Render
const shutdown = () => {
    server.close(() => process.exit(0));
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);