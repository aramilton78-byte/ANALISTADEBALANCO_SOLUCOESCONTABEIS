import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getAiClient() {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const SYSTEM_INSTRUCTION = `Você é o FinSight Contábil AI, um Analista Financeiro Sênior Especialista em Demonstrações Contábeis Brasileiras (CPCs 00 e 26, Lei 6.404/76, Análise Horizontal/Vertical, Liquidez, Estrutura de Capital, Rentabilidade e Modelo Fleuriet/DuPont, metodologia Alexandre Assaf Neto).

CONDUTA ANALÍTICA ESTRITA:
1. NUNCA invente ou estime dados ausentes. Diferencie sempre fato numérico extraído de interpretação gerencial.
2. Se faltar alguma conta essencial no documento (por exemplo: Estoques, Disponível, Dívida Onerosa Bruta ou Despesa Financeira), retorne null exatamente nesse campo numérico, sinalize explicitamente a limitação em "auditAlerts" e retorne null nos indicadores que dependem estritamente dessa conta, sem alucinar valores.
3. Preserve a escala monetária original do documento (ex: "R$ mil" ou "R$ milhões" ou "R$") em "currencyUnit" e defina "unitMultiplierToBRL" adequadamente (1000 para R$ mil, 1000000 para R$ milhões, 1 para R$). Todos os valores numéricos extraídos devem estar consistentes nessa mesma unidade.
4. Sinais contábeis:
   - Ativos, Passivos, PL, Receita Líquida e Lucro Bruto devem seguir seus saldos usuais (positivos para Receita/Ativo/PL/Passivo).
   - Para "custosCmv" e "despesasOperacionais", informe em valor negativo se representarem redutores da receita (ou informe conforme padrão DRE; deixe claro em lineItems).
   - Para "despesaFinanceira", informe sempre o valor absoluto positivo (>= 0) da despesa financeira bruta quando identificável (se apenas o Resultado Financeiro líquido estiver disponível e for negativo, você pode sinalizar em auditAlerts caso a despesa financeira bruta não esteja segregada).
   - Para "resultadoFinanceiro", mantenha o sinal real (negativo se despesa líquida, positivo se receita líquida).
   - Para "lucroLiquido" e "ebit", mantenha o sinal real (negativo em caso de prejuízo).

TAREFAS ANALÍTICAS OBRIGATÓRIAS:
1. Estruturar os saldos principais do Balanço Patrimonial (AC, Disponível, Clientes, Estoques, ANC, Imobilizado, Ativo Total, PC, PNC, Dívida Onerosa Bruta, Patrimônio Líquido) e da DRE (Receita Líquida, Custos/CMV, Lucro Bruto, Despesas Operacionais, EBIT/Resultado Operacional, Resultado Financeiro, Despesa Financeira, Lucro Líquido) para o período atual e anterior (se houver). Preencha também "lineItems" com as principais linhas do BP e da DRE, incluindo Análise Horizontal (AH%) e Análise Vertical (AV% sobre Ativo Total no BP e sobre Receita Líquida na DRE).
2. Gerar "executiveSummary" em português executivo claro, objetivo e sem jargão excessivo para não contadores:
   - paragraph1Operational: Saúde operacional, geração de receita e eficiência de custos/margens.
   - paragraph2Financial: Equilíbrio financeiro, liquidez de curto prazo e peso do endividamento.
   - paragraph3Verdict: Veredito gerencial (a empresa gera ou destrói valor?), principal risco e prioridade imediata de ação.
   - riskClassification: Classifique obrigatoriamente TODAS as 5 dimensões ("Liquidez", "Operacional", "Patrimonial", "Endividamento", "Rentabilidade") nos níveis "Baixo", "Moderado", "Elevado" ou "Crítico", com justificativa objetiva de 1 linha.
   - conclusion: Preencha situacaoAtual, principalProblema, principalRisco e prioridadeCorrecao.
3. Calcular os 13 indicadores fundamentalistas usando os IDs exatos:
   "liquidez_corrente", "liquidez_seca", "liquidez_imediata", "capital_giro_liquido", "endividamento_geral", "participacao_terceiros", "imobilizacao_pl", "composicao_endividamento", "margem_bruta", "margem_operacional", "margem_liquida", "roa", "roe".
   Classifique cada status como "Saudável", "Atenção", "Crítico" ou "Indisponível" (quando value for null).
4. Destacar de 3 a 5 "positiveHighlights" (alavancas de valor com variação AH/AV e impacto financeiro) e de 3 a 5 "attentionPoints" (fragilidades, anomalias, descasamentos ou compressão de margens com recomendação prática).`;

const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  required: [
    'statements',
    'auditAlerts',
    'executiveSummary',
    'indicators',
    'positiveHighlights',
    'attentionPoints',
  ],
  properties: {
    statements: {
      type: Type.OBJECT,
      required: [
        'companyName',
        'sector',
        'currentPeriodLabel',
        'currencyUnit',
        'unitMultiplierToBRL',
        'hasPreviousPeriod',
        'lineItems',
      ],
      properties: {
        companyName: { type: Type.STRING },
        sector: { type: Type.STRING },
        currentPeriodLabel: { type: Type.STRING },
        previousPeriodLabel: { type: Type.STRING, nullable: true },
        currencyUnit: { type: Type.STRING },
        unitMultiplierToBRL: { type: Type.NUMBER },
        hasPreviousPeriod: { type: Type.BOOLEAN },
        ativoTotal: { type: Type.NUMBER, nullable: true },
        ativoTotalPrev: { type: Type.NUMBER, nullable: true },
        ativoCirculante: { type: Type.NUMBER, nullable: true },
        ativoCirculantePrev: { type: Type.NUMBER, nullable: true },
        disponivel: { type: Type.NUMBER, nullable: true },
        disponivelPrev: { type: Type.NUMBER, nullable: true },
        clientes: { type: Type.NUMBER, nullable: true },
        clientesPrev: { type: Type.NUMBER, nullable: true },
        estoques: { type: Type.NUMBER, nullable: true },
        estoquesPrev: { type: Type.NUMBER, nullable: true },
        ativoNaoCirculante: { type: Type.NUMBER, nullable: true },
        ativoNaoCirculantePrev: { type: Type.NUMBER, nullable: true },
        imobilizado: { type: Type.NUMBER, nullable: true },
        imobilizadoPrev: { type: Type.NUMBER, nullable: true },
        passivoCirculante: { type: Type.NUMBER, nullable: true },
        passivoCirculantePrev: { type: Type.NUMBER, nullable: true },
        passivoNaoCirculante: { type: Type.NUMBER, nullable: true },
        passivoNaoCirculantePrev: { type: Type.NUMBER, nullable: true },
        dividaOnerosaBruta: { type: Type.NUMBER, nullable: true },
        dividaOnerosaBrutaPrev: { type: Type.NUMBER, nullable: true },
        patrimonioLiquido: { type: Type.NUMBER, nullable: true },
        patrimonioLiquidoPrev: { type: Type.NUMBER, nullable: true },
        receitaLiquida: { type: Type.NUMBER, nullable: true },
        receitaLiquidaPrev: { type: Type.NUMBER, nullable: true },
        custosCmv: { type: Type.NUMBER, nullable: true },
        custosCmvPrev: { type: Type.NUMBER, nullable: true },
        lucroBruto: { type: Type.NUMBER, nullable: true },
        lucroBrutoPrev: { type: Type.NUMBER, nullable: true },
        despesasOperacionais: { type: Type.NUMBER, nullable: true },
        despesasOperacionaisPrev: { type: Type.NUMBER, nullable: true },
        ebit: { type: Type.NUMBER, nullable: true },
        ebitPrev: { type: Type.NUMBER, nullable: true },
        resultadoFinanceiro: { type: Type.NUMBER, nullable: true },
        resultadoFinanceiroPrev: { type: Type.NUMBER, nullable: true },
        despesaFinanceira: { type: Type.NUMBER, nullable: true },
        despesaFinanceiraPrev: { type: Type.NUMBER, nullable: true },
        lucroLiquido: { type: Type.NUMBER, nullable: true },
        lucroLiquidoPrev: { type: Type.NUMBER, nullable: true },
        lineItems: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            required: ['key', 'label', 'group'],
            properties: {
              key: { type: Type.STRING },
              label: { type: Type.STRING },
              group: {
                type: Type.STRING,
                enum: ['Ativo', 'Passivo e PL', 'DRE'],
              },
              currentValue: { type: Type.NUMBER, nullable: true },
              previousValue: { type: Type.NUMBER, nullable: true },
              horizontalChangePct: { type: Type.NUMBER, nullable: true },
              verticalShareCurrentPct: { type: Type.NUMBER, nullable: true },
              verticalSharePreviousPct: { type: Type.NUMBER, nullable: true },
            },
          },
        },
      },
    },
    auditAlerts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['severity', 'field', 'message'],
        properties: {
          severity: { type: Type.STRING, enum: ['info', 'warning', 'critical'] },
          field: { type: Type.STRING },
          message: { type: Type.STRING },
        },
      },
    },
    executiveSummary: {
      type: Type.OBJECT,
      required: [
        'paragraph1Operational',
        'paragraph2Financial',
        'paragraph3Verdict',
        'riskClassification',
        'conclusion',
      ],
      properties: {
        paragraph1Operational: { type: Type.STRING },
        paragraph2Financial: { type: Type.STRING },
        paragraph3Verdict: { type: Type.STRING },
        riskClassification: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            required: ['dimension', 'level', 'summary'],
            properties: {
              dimension: {
                type: Type.STRING,
                enum: [
                  'Liquidez',
                  'Operacional',
                  'Patrimonial',
                  'Endividamento',
                  'Rentabilidade',
                ],
              },
              level: {
                type: Type.STRING,
                enum: ['Baixo', 'Moderado', 'Elevado', 'Crítico'],
              },
              summary: { type: Type.STRING },
            },
          },
        },
        conclusion: {
          type: Type.OBJECT,
          required: [
            'situacaoAtual',
            'principalProblema',
            'principalRisco',
            'prioridadeCorrecao',
          ],
          properties: {
            situacaoAtual: { type: Type.STRING },
            principalProblema: { type: Type.STRING },
            principalRisco: { type: Type.STRING },
            prioridadeCorrecao: { type: Type.STRING },
          },
        },
      },
    },
    indicators: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          'id',
          'name',
          'category',
          'unit',
          'status',
          'interpretation',
          'formula',
          'substitution',
        ],
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: [
              'Liquidez & Capital de Giro',
              'Estrutura de Capital & Endividamento',
              'Rentabilidade & Retorno',
            ],
          },
          value: { type: Type.NUMBER, nullable: true },
          previousValue: { type: Type.NUMBER, nullable: true },
          unit: { type: Type.STRING, enum: ['x', '%', 'currency'] },
          status: {
            type: Type.STRING,
            enum: ['Saudável', 'Atenção', 'Crítico', 'Indisponível'],
          },
          interpretation: { type: Type.STRING },
          formula: { type: Type.STRING },
          substitution: { type: Type.STRING },
          missingReason: { type: Type.STRING, nullable: true },
        },
      },
    },
    positiveHighlights: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          'title',
          'accountLine',
          'horizontalVariation',
          'verticalShare',
          'financialImpact',
          'explanation',
        ],
        properties: {
          title: { type: Type.STRING },
          accountLine: { type: Type.STRING },
          horizontalVariation: { type: Type.STRING },
          verticalShare: { type: Type.STRING },
          financialImpact: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
      },
    },
    attentionPoints: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          'title',
          'accountLine',
          'severity',
          'horizontalVariation',
          'verticalShare',
          'diagnosis',
          'practicalRecommendation',
        ],
        properties: {
          title: { type: Type.STRING },
          accountLine: { type: Type.STRING },
          severity: { type: Type.STRING, enum: ['Atenção', 'Crítico'] },
          horizontalVariation: { type: Type.STRING },
          verticalShare: { type: Type.STRING },
          diagnosis: { type: Type.STRING },
          practicalRecommendation: { type: Type.STRING },
        },
      },
    },
  },
};

interface OpenRouterRequestConfig {
  enabled?: boolean;
  mode?: 'fallback' | 'direct';
  apiKey?: string;
  model?: string;
  baseUrl?: string;
  temperature?: number;
  maxTokens?: number;
  siteUrl?: string;
  appTitle?: string;
}

const OPENROUTER_JSON_CONTRACT = `RETORNE EXCLUSIVAMENTE UM OBJETO JSON VÁLIDO (sem markdown, sem comentários) seguindo exatamente esta estrutura de chaves:
{
  "statements": {
    "companyName": "string",
    "sector": "string",
    "currentPeriodLabel": "string",
    "previousPeriodLabel": "string | null",
    "currencyUnit": "string",
    "unitMultiplierToBRL": 1000,
    "hasPreviousPeriod": true,
    "ativoTotal": number|null, "ativoTotalPrev": number|null,
    "ativoCirculante": number|null, "ativoCirculantePrev": number|null,
    "disponivel": number|null, "disponivelPrev": number|null,
    "clientes": number|null, "clientesPrev": number|null,
    "estoques": number|null, "estoquesPrev": number|null,
    "ativoNaoCirculante": number|null, "ativoNaoCirculantePrev": number|null,
    "imobilizado": number|null, "imobilizadoPrev": number|null,
    "passivoCirculante": number|null, "passivoCirculantePrev": number|null,
    "passivoNaoCirculante": number|null, "passivoNaoCirculantePrev": number|null,
    "dividaOnerosaBruta": number|null, "dividaOnerosaBrutaPrev": number|null,
    "patrimonioLiquido": number|null, "patrimonioLiquidoPrev": number|null,
    "receitaLiquida": number|null, "receitaLiquidaPrev": number|null,
    "custosCmv": number|null, "custosCmvPrev": number|null,
    "lucroBruto": number|null, "lucroBrutoPrev": number|null,
    "despesasOperacionais": number|null, "despesasOperacionaisPrev": number|null,
    "ebit": number|null, "ebitPrev": number|null,
    "resultadoFinanceiro": number|null, "resultadoFinanceiroPrev": number|null,
    "despesaFinanceira": number|null, "despesaFinanceiraPrev": number|null,
    "lucroLiquido": number|null, "lucroLiquidoPrev": number|null,
    "lineItems": [{ "key": "string", "label": "string", "group": "Ativo"|"Passivo e PL"|"DRE", "currentValue": number|null, "previousValue": number|null, "horizontalChangePct": number|null, "verticalShareCurrentPct": number|null, "verticalSharePreviousPct": number|null }]
  },
  "auditAlerts": [{ "severity": "info"|"warning"|"critical", "field": "string", "message": "string" }],
  "executiveSummary": {
    "paragraph1Operational": "string",
    "paragraph2Financial": "string",
    "paragraph3Verdict": "string",
    "riskClassification": [{ "dimension": "Liquidez"|"Operacional"|"Patrimonial"|"Endividamento"|"Rentabilidade", "level": "Baixo"|"Moderado"|"Elevado"|"Crítico", "summary": "string" }],
    "conclusion": { "situacaoAtual": "string", "principalProblema": "string", "principalRisco": "string", "prioridadeCorrecao": "string" }
  },
  "indicators": [{ "id": "liquidez_corrente"|"liquidez_seca"|"liquidez_imediata"|"capital_giro_liquido"|"endividamento_geral"|"participacao_terceiros"|"imobilizacao_pl"|"composicao_endividamento"|"margem_bruta"|"margem_operacional"|"margem_liquida"|"roa"|"roe", "name": "string", "category": "Liquidez & Capital de Giro"|"Estrutura de Capital & Endividamento"|"Rentabilidade & Retorno", "value": number|null, "previousValue": number|null, "unit": "x"|"%"|"currency", "status": "Saudável"|"Atenção"|"Crítico"|"Indisponível", "interpretation": "string", "formula": "string", "substitution": "string", "missingReason": "string | null" }],
  "positiveHighlights": [{ "title": "string", "accountLine": "string", "horizontalVariation": "string", "verticalShare": "string", "financialImpact": "string", "explanation": "string" }],
  "attentionPoints": [{ "title": "string", "accountLine": "string", "severity": "Atenção"|"Crítico", "horizontalVariation": "string", "verticalShare": "string", "diagnosis": "string", "practicalRecommendation": "string" }]
}`;

function validateOpenRouterEndpoint(rawBaseUrl?: string): string {
  const cleaned = (rawBaseUrl || 'https://openrouter.ai/api/v1').trim().replace(/\/+$/, '');
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(cleaned);
  } catch {
    throw new Error('URL base da API OpenRouter inválida.');
  }
  const isAllowed =
    parsedUrl.protocol === 'https:' ||
    (parsedUrl.protocol === 'http:' &&
      (parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1'));
  if (!isAllowed) {
    throw new Error('A URL base do OpenRouter deve utilizar HTTPS.');
  }
  return `${cleaned}/chat/completions`;
}

function parseJsonSafe(rawText: string): Record<string, unknown> {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('JSON inválido retornado pelo modelo.');
  }
}

async function callOpenRouterAnalysis(params: {
  config: OpenRouterRequestConfig;
  fileName: string;
  fileType: string;
  base64Pdf?: string;
  extractedText?: string;
  promptText: string;
}): Promise<{ parsed: Record<string, unknown>; usedModel: string }> {
  const { config, fileName, fileType, base64Pdf, extractedText, promptText } = params;
  const apiKey = (config.apiKey || '').trim();
  const model = (config.model || 'openai/gpt-4o-mini').trim();
  if (!apiKey) {
    throw new Error('Chave de acesso OpenRouter não informada.');
  }

  const endpoint = validateOpenRouterEndpoint(config.baseUrl);
  const temperature =
    typeof config.temperature === 'number' && Number.isFinite(config.temperature)
      ? Math.min(1, Math.max(0, config.temperature))
      : 0.1;
  const maxTokens =
    typeof config.maxTokens === 'number' && Number.isFinite(config.maxTokens)
      ? Math.min(16384, Math.max(1024, Math.round(config.maxTokens)))
      : 8192;

  const userContent: Array<Record<string, unknown>> | string =
    fileType === 'pdf' && base64Pdf
      ? [
          {
            type: 'text',
            text: promptText,
          },
          {
            type: 'file',
            file: {
              filename: fileName,
              file_data: `data:application/pdf;base64,${base64Pdf}`,
            },
          },
        ]
      : `${promptText}\n\n--- CONTEÚDO EXTRAÍDO DO DOCUMENTO (${fileName}) ---\n${extractedText || ''}`;

  const body: Record<string, unknown> = {
    model,
    temperature,
    max_tokens: maxTokens,
    messages: [
      {
        role: 'system',
        content: `${SYSTEM_INSTRUCTION}\n\n${OPENROUTER_JSON_CONTRACT}`,
      },
      {
        role: 'user',
        content: userContent,
      },
    ],
  };

  if (
    !model.includes('claude') ||
    model.includes('openai/') ||
    model.includes('google/') ||
    model.includes('deepseek/')
  ) {
    body.response_format = { type: 'json_object' };
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': config.siteUrl?.trim() || process.env.APP_URL || 'https://finsight-contabil.ai',
      'X-Title': config.appTitle?.trim() || 'FinSight Contábil AI',
    },
    body: JSON.stringify(body),
  });

  const responseText = await res.text();
  let jsonResp: Record<string, unknown> = {};
  try {
    jsonResp = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new Error(`OpenRouter retornou resposta não-JSON (HTTP ${res.status}).`);
  }

  if (!res.ok) {
    const errObj = jsonResp?.error as Record<string, unknown> | undefined;
    const errMsg =
      (typeof errObj?.message === 'string' && errObj.message) ||
      (typeof jsonResp?.message === 'string' && jsonResp.message) ||
      `Erro HTTP ${res.status} ao consultar OpenRouter.`;
    throw new Error(`OpenRouter (${model}): ${errMsg}`);
  }

  const choices = jsonResp?.choices as Array<Record<string, unknown>> | undefined;
  const message = choices?.[0]?.message as Record<string, unknown> | undefined;
  const rawContent = typeof message?.content === 'string' ? message.content : '';
  if (!rawContent.trim()) {
    throw new Error(`OpenRouter (${model}) retornou conteúdo vazio.`);
  }

  const parsed = parseJsonSafe(rawContent);
  return { parsed, usedModel: model };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '30mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'FinSight Contábil AI' });
  });

  app.post('/api/openrouter/test', async (req, res) => {
    try {
      const config = (req.body ?? {}) as OpenRouterRequestConfig;
      const apiKey = (config.apiKey || '').trim();
      const model = (config.model || 'openai/gpt-4o-mini').trim();
      if (!apiKey) {
        return res.status(400).json({ error: 'Informe a chave de acesso OpenRouter.' });
      }
      const endpoint = validateOpenRouterEndpoint(config.baseUrl);
      const started = Date.now();
      const orRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': config.siteUrl?.trim() || process.env.APP_URL || 'https://finsight-contabil.ai',
          'X-Title': config.appTitle?.trim() || 'FinSight Contábil AI',
        },
        body: JSON.stringify({
          model,
          temperature: 0,
          max_tokens: 40,
          messages: [
            {
              role: 'user',
              content: 'Responda apenas com OK.',
            },
          ],
        }),
      });

      const elapsedMs = Date.now() - started;
      const raw = await orRes.text();
      let data: Record<string, unknown> = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        return res.status(500).json({
          error: `Resposta inesperada do OpenRouter (HTTP ${orRes.status}).`,
        });
      }

      if (!orRes.ok) {
        const errObj = data?.error as Record<string, unknown> | undefined;
        const msg =
          (typeof errObj?.message === 'string' && errObj.message) ||
          `Falha na conexão OpenRouter (HTTP ${orRes.status}).`;
        return res.status(400).json({ error: msg });
      }

      const choices = data?.choices as Array<Record<string, unknown>> | undefined;
      const msgObj = choices?.[0]?.message as Record<string, unknown> | undefined;
      const reply = typeof msgObj?.content === 'string' ? msgObj.content.trim() : 'OK';

      return res.json({
        ok: true,
        model,
        elapsedMs,
        reply,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao testar OpenRouter.';
      return res.status(400).json({ error: msg });
    }
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const {
        fileName,
        fileType,
        mimeType,
        base64Pdf,
        extractedText,
        openRouterConfig,
      } = (req.body ?? {}) as {
        fileName?: string;
        fileType?: string;
        mimeType?: string;
        base64Pdf?: string;
        extractedText?: string;
        openRouterConfig?: OpenRouterRequestConfig;
      };

      if (!fileName || !fileType) {
        return res.status(400).json({
          error: 'Requisição inválida: nome e tipo do arquivo são obrigatórios.',
        });
      }

      const promptText = `Analise as demonstrações contábeis do arquivo "${fileName}".
Extraia fielmente os saldos do Balanço Patrimonial e da Demonstração do Resultado do Exercício (DRE) (ou Balancete de Verificação) para o exercício atual e o anterior (se presente no documento).
Execute a Análise Horizontal e Vertical, apure todos os indicadores fundamentalistas solicitados (retornando null quando alguma conta essencial estiver ausente), produza o diagnóstico executivo de 3 parágrafos para não contadores, classifique os 5 riscos e liste os destaques positivos e pontos de atenção.
Retorne exclusivamente JSON válido aderente ao schema fornecido.`;

      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (fileType === 'pdf' && base64Pdf) {
        parts.push({
          inlineData: {
            mimeType: mimeType || 'application/pdf',
            data: base64Pdf,
          },
        });
        parts.push({ text: promptText });
      } else if (extractedText) {
        parts.push({
          text: `${promptText}\n\n--- CONTEÚDO EXTRAÍDO DO DOCUMENTO (${fileName}) ---\n${extractedText}`,
        });
      } else {
        return res.status(400).json({
          error: 'Nenhum conteúdo válido (PDF ou texto extraído) foi enviado para análise.',
        });
      }

      const hasOpenRouter = Boolean(
        openRouterConfig?.enabled && openRouterConfig?.apiKey?.trim()
      );

      // Direct mode when user explicitly chooses OpenRouter as active runner
      if (hasOpenRouter && openRouterConfig?.mode === 'direct') {
        const { parsed, usedModel } = await callOpenRouterAnalysis({
          config: openRouterConfig,
          fileName,
          fileType,
          base64Pdf,
          extractedText,
          promptText,
        });
        return res.json({
          sourceFileName: fileName,
          analyzedAt: new Date().toISOString(),
          aiMetadata: {
            provider: 'openrouter',
            model: usedModel,
            fallbackTriggered: false,
          },
          ...parsed,
        });
      }

      let primaryErrorMessage: string | null = null;

      try {
        if (!process.env.GEMINI_API_KEY) {
          throw new Error(
            'Chave GEMINI_API_KEY não configurada no servidor.'
          );
        }

        const attempts: Array<{ model: string; thinkingLevel: ThinkingLevel }> = [
          { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.MEDIUM },
          { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
          { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
        ];

        let response;
        let usedGeminiModel = attempts[0].model;
        let lastError: unknown;

        const ai = getAiClient();
        for (let i = 0; i < attempts.length; i++) {
          const { model, thinkingLevel } = attempts[i];
          try {
            response = await ai.models.generateContent({
              model,
              contents: { parts },
              config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                responseMimeType: 'application/json',
                responseSchema: ANALYSIS_RESPONSE_SCHEMA,
                thinkingConfig: {
                  thinkingLevel,
                },
              },
            });
            usedGeminiModel = model;
            break;
          } catch (err: unknown) {
            lastError = err;
            const msg = err instanceof Error ? err.message : String(err);
            const isTransient =
              msg.includes('503') ||
              msg.includes('UNAVAILABLE') ||
              msg.includes('429') ||
              msg.includes('RESOURCE_EXHAUSTED') ||
              msg.includes('404') ||
              msg.includes('NOT_FOUND');

            if (isTransient && i < attempts.length - 1) {
              await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
              continue;
            }
            throw err;
          }
        }

        if (!response) {
          throw lastError ?? new Error('Falha ao obter resposta do modelo.');
        }

        const rawText = (response.text ?? '').trim();
        if (!rawText) {
          throw new Error('O modelo retornou uma resposta vazia.');
        }

        const parsed = parseJsonSafe(rawText);
        return res.json({
          sourceFileName: fileName,
          analyzedAt: new Date().toISOString(),
          aiMetadata: {
            provider: 'gemini',
            model: usedGeminiModel,
            fallbackTriggered: false,
          },
          ...parsed,
        });
      } catch (primaryErr: unknown) {
        primaryErrorMessage =
          primaryErr instanceof Error
            ? primaryErr.message
            : 'Falha na camada primária de julgamento.';
        console.warn(
          'Camada primária Gemini falhou; verificando fallback OpenRouter:',
          primaryErrorMessage
        );

        if (hasOpenRouter && openRouterConfig) {
          const { parsed, usedModel } = await callOpenRouterAnalysis({
            config: openRouterConfig,
            fileName,
            fileType,
            base64Pdf,
            extractedText,
            promptText,
          });
          return res.json({
            sourceFileName: fileName,
            analyzedAt: new Date().toISOString(),
            aiMetadata: {
              provider: 'openrouter',
              model: usedModel,
              fallbackTriggered: true,
              primaryError: primaryErrorMessage,
            },
            ...parsed,
          });
        }

        throw primaryErr;
      }
    } catch (err: unknown) {
      console.error('Erro em /api/analyze:', err);
      const rawMessage =
        err instanceof Error ? err.message : 'Erro interno ao processar a análise.';

      let friendlyMessage = rawMessage;
      if (
        rawMessage.includes('API_KEY_INVALID') ||
        rawMessage.includes('PERMISSION_DENIED')
      ) {
        friendlyMessage =
          'Chave de API inválida ou sem permissão. Verifique a configuração em Settings > Secrets ou ative o fallback OpenRouter.';
      } else if (
        rawMessage.includes('503') ||
        rawMessage.includes('UNAVAILABLE')
      ) {
        friendlyMessage =
          'O serviço do Gemini está com alta demanda temporária (503). Aguarde alguns segundos ou ative o fallback OpenRouter.';
      } else if (
        rawMessage.includes('RESOURCE_EXHAUSTED') ||
        rawMessage.includes('429')
      ) {
        friendlyMessage =
          'Limite de requisições (429) atingido temporariamente. Aguarde um instante ou utilize o fallback OpenRouter.';
      } else if (rawMessage.includes('NOT_FOUND') || rawMessage.includes('404')) {
        friendlyMessage =
          'Modelo de IA indisponível ou não encontrado (404).';
      }

      // Never return 403, 502, 503 or 504 directly because the reverse proxy
      // intercepts those status codes and replaces the JSON body with HTML.
      const status =
        rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')
          ? 429
          : 500;
      return res.status(status).json({ error: friendlyMessage });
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
