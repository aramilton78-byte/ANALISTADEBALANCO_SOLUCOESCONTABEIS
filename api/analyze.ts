import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  analyzeFinancialStatement,
  formatApiError,
  type AnalyzeInput,
} from '../lib/analyzer.ts';

export const maxDuration = 60;

type VercelRequest = IncomingMessage & { body?: unknown };

async function readJsonBody(req: VercelRequest): Promise<AnalyzeInput> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      return (req.body ? JSON.parse(req.body) : {}) as AnalyzeInput;
    }
    return req.body as AnalyzeInput;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as AnalyzeInput;
}

function sendJson(res: ServerResponse, status: number, data: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export default async function handler(req: VercelRequest, res: ServerResponse) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Método não permitido. Utilize POST.' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const result = await analyzeFinancialStatement(body);
    sendJson(res, 200, result);
  } catch (err: unknown) {
    console.error('Erro na função Vercel /api/analyze:', err);
    const { status, message } = formatApiError(err);
    sendJson(res, status, { error: message });
  }
}
