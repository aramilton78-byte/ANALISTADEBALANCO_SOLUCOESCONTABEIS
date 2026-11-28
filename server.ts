import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  analyzeFinancialStatement,
  formatApiError,
  testOpenRouterConnection,
  type AnalyzeInput,
  type OpenRouterRequestConfig,
} from './lib/analyzer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '30mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'FinSight Contábil AI' });
  });

  app.post('/api/openrouter/test', async (req, res) => {
    try {
      const result = await testOpenRouterConnection(
        (req.body ?? {}) as OpenRouterRequestConfig
      );
      return res.json(result);
    } catch (err: unknown) {
      const { status, message } = formatApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const result = await analyzeFinancialStatement(
        (req.body ?? {}) as AnalyzeInput
      );
      return res.json(result);
    } catch (err: unknown) {
      console.error('Erro em /api/analyze:', err);
      const { status, message } = formatApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'Rota de API não encontrada.' });
  });

  app.use(
    '/api',
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      const msg =
        err instanceof Error ? err.message : 'Erro ao processar requisição JSON.';
      const status = msg.toLowerCase().includes('entity too large') ? 413 : 400;
      res.status(status).json({
        error:
          status === 413
            ? 'O arquivo enviado excede o limite de tamanho permitido pelo servidor.'
            : msg,
      });
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FinSight Contábil AI server listening on port ${PORT}`);
  });
}

startServer();
