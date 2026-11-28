import { useEffect, useState } from 'react';
import { SAMPLE_ANALYSIS_RESULT } from './data/sampleStatement';
import {
  FinancialAnalysisResult,
  OpenRouterConfig,
} from './types/financial';
import { parseFinancialFile } from './utils/fileParser';
import { reconcileIndicators } from './utils/financialMath';
import { UploadWorkspace } from './components/UploadWorkspace';
import { AuditStrip } from './components/AuditStrip';
import { TabExecutiveSummary } from './components/TabExecutiveSummary';
import { TabIndicators } from './components/TabIndicators';
import { TabHighlights } from './components/TabHighlights';
import { TabSimulator } from './components/TabSimulator';
import { TabAiConfig } from './components/TabAiConfig';

type TabKey = 'summary' | 'indicators' | 'highlights' | 'simulator' | 'ai_config';
type PreAnalysisView = 'upload' | 'ai_config';

const STORAGE_KEY = 'finsight_openrouter_config_v1';

const DEFAULT_OPENROUTER_CONFIG: OpenRouterConfig = {
  enabled: false,
  mode: 'fallback',
  apiKey: '',
  model: 'openai/gpt-4o-mini',
  baseUrl: 'https://openrouter.ai/api/v1',
  temperature: 0.1,
  maxTokens: 8192,
  siteUrl: typeof window !== 'undefined' ? window.location.origin : '',
  appTitle: 'FinSight Contábil AI',
};

function loadSavedOpenRouterConfig(): OpenRouterConfig {
  if (typeof window === 'undefined') return DEFAULT_OPENROUTER_CONFIG;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_OPENROUTER_CONFIG;
    const parsed = JSON.parse(raw) as Partial<OpenRouterConfig>;
    return {
      ...DEFAULT_OPENROUTER_CONFIG,
      ...parsed,
    };
  } catch {
    return DEFAULT_OPENROUTER_CONFIG;
  }
}

function normalizeAnalysisResult(
  raw: Partial<FinancialAnalysisResult>
): FinancialAnalysisResult {
  const statements = {
    companyName: raw.statements?.companyName || 'Empresa Analisada',
    sector: raw.statements?.sector || 'Setor não especificado',
    currentPeriodLabel: raw.statements?.currentPeriodLabel || 'Atual',
    previousPeriodLabel: raw.statements?.previousPeriodLabel ?? null,
    currencyUnit: raw.statements?.currencyUnit || 'R$',
    unitMultiplierToBRL: raw.statements?.unitMultiplierToBRL ?? 1,
    hasPreviousPeriod: Boolean(raw.statements?.hasPreviousPeriod),
    ativoTotal: raw.statements?.ativoTotal ?? null,
    ativoTotalPrev: raw.statements?.ativoTotalPrev ?? null,
    ativoCirculante: raw.statements?.ativoCirculante ?? null,
    ativoCirculantePrev: raw.statements?.ativoCirculantePrev ?? null,
    disponivel: raw.statements?.disponivel ?? null,
    disponivelPrev: raw.statements?.disponivelPrev ?? null,
    clientes: raw.statements?.clientes ?? null,
    clientesPrev: raw.statements?.clientesPrev ?? null,
    estoques: raw.statements?.estoques ?? null,
    estoquesPrev: raw.statements?.estoquesPrev ?? null,
    ativoNaoCirculante: raw.statements?.ativoNaoCirculante ?? null,
    ativoNaoCirculantePrev: raw.statements?.ativoNaoCirculantePrev ?? null,
    imobilizado: raw.statements?.imobilizado ?? null,
    imobilizadoPrev: raw.statements?.imobilizadoPrev ?? null,
    passivoCirculante: raw.statements?.passivoCirculante ?? null,
    passivoCirculantePrev: raw.statements?.passivoCirculantePrev ?? null,
    passivoNaoCirculante: raw.statements?.passivoNaoCirculante ?? null,
    passivoNaoCirculantePrev: raw.statements?.passivoNaoCirculantePrev ?? null,
    dividaOnerosaBruta: raw.statements?.dividaOnerosaBruta ?? null,
    dividaOnerosaBrutaPrev: raw.statements?.dividaOnerosaBrutaPrev ?? null,
    patrimonioLiquido: raw.statements?.patrimonioLiquido ?? null,
    patrimonioLiquidoPrev: raw.statements?.patrimonioLiquidoPrev ?? null,
    receitaLiquida: raw.statements?.receitaLiquida ?? null,
    receitaLiquidaPrev: raw.statements?.receitaLiquidaPrev ?? null,
    custosCmv: raw.statements?.custosCmv ?? null,
    custosCmvPrev: raw.statements?.custosCmvPrev ?? null,
    lucroBruto: raw.statements?.lucroBruto ?? null,
    lucroBrutoPrev: raw.statements?.lucroBrutoPrev ?? null,
    despesasOperacionais: raw.statements?.despesasOperacionais ?? null,
    despesasOperacionaisPrev: raw.statements?.despesasOperacionaisPrev ?? null,
    ebit: raw.statements?.ebit ?? null,
    ebitPrev: raw.statements?.ebitPrev ?? null,
    resultadoFinanceiro: raw.statements?.resultadoFinanceiro ?? null,
    resultadoFinanceiroPrev: raw.statements?.resultadoFinanceiroPrev ?? null,
    despesaFinanceira: raw.statements?.despesaFinanceira ?? null,
    despesaFinanceiraPrev: raw.statements?.despesaFinanceiraPrev ?? null,
    lucroLiquido: raw.statements?.lucroLiquido ?? null,
    lucroLiquidoPrev: raw.statements?.lucroLiquidoPrev ?? null,
    lineItems: Array.isArray(raw.statements?.lineItems)
      ? raw.statements.lineItems
      : [],
  };

  return {
    sourceFileName: raw.sourceFileName || 'Documento',
    analyzedAt: raw.analyzedAt || new Date().toISOString(),
    aiMetadata: raw.aiMetadata,
    statements,
    auditAlerts: Array.isArray(raw.auditAlerts) ? raw.auditAlerts : [],
    executiveSummary: {
      paragraph1Operational:
        raw.executiveSummary?.paragraph1Operational ||
        'Dados operacionais insuficientes para detalhamento completo.',
      paragraph2Financial:
        raw.executiveSummary?.paragraph2Financial ||
        'Dados financeiros insuficientes para detalhamento completo.',
      paragraph3Verdict:
        raw.executiveSummary?.paragraph3Verdict ||
        'Recomenda-se complementar o documento com as demonstrações integrais.',
      riskClassification: Array.isArray(raw.executiveSummary?.riskClassification)
        ? raw.executiveSummary.riskClassification
        : [],
      conclusion: {
        situacaoAtual:
          raw.executiveSummary?.conclusion?.situacaoAtual || 'Não informado.',
        principalProblema:
          raw.executiveSummary?.conclusion?.principalProblema || 'Não informado.',
        principalRisco:
          raw.executiveSummary?.conclusion?.principalRisco || 'Não informado.',
        prioridadeCorrecao:
          raw.executiveSummary?.conclusion?.prioridadeCorrecao || 'Não informado.',
      },
    },
    indicators: reconcileIndicators(
      statements,
      Array.isArray(raw.indicators) ? raw.indicators : []
    ),
    positiveHighlights: Array.isArray(raw.positiveHighlights)
      ? raw.positiveHighlights
      : [],
    attentionPoints: Array.isArray(raw.attentionPoints)
      ? raw.attentionPoints
      : [],
  };
}

const TABS: Array<{ key: TabKey; label: string; shortLabel: string }> = [
  {
    key: 'summary',
    label: '1. Resumo Técnico Executivo',
    shortLabel: 'Resumo Executivo',
  },
  {
    key: 'indicators',
    label: '2. Indicadores Fundamentalistas',
    shortLabel: 'Indicadores',
  },
  {
    key: 'highlights',
    label: '3. Destaques Positivos & Atenção',
    shortLabel: 'Destaques',
  },
  {
    key: 'simulator',
    label: '4. Simulador de Sensibilidade',
    shortLabel: 'Simulador',
  },
  {
    key: 'ai_config',
    label: '5. IA & Fallback (OpenRouter)',
    shortLabel: 'IA & Fallback',
  },
];

export default function App() {
  const [analysis, setAnalysis] = useState<FinancialAnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('summary');
  const [preView, setPreView] = useState<PreAnalysisView>('upload');
  const [openRouterConfig, setOpenRouterConfig] = useState<OpenRouterConfig>(
    loadSavedOpenRouterConfig
  );
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(openRouterConfig));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [openRouterConfig]);

  const handleFileSelected = async (file: File) => {
    setErrorMessage(null);
    setIsLoading(true);
    setLoadingStage('Lendo e estruturando o documento selecionado...');

    const hasFallbackReady = Boolean(
      openRouterConfig.enabled && openRouterConfig.apiKey.trim()
    );

    try {
      const parsed = await parseFinancialFile(file);
      if (hasFallbackReady && openRouterConfig.mode === 'direct') {
        setLoadingStage(
          `Analisando demonstrações via OpenRouter (${openRouterConfig.model})...`
        );
      } else if (hasFallbackReady) {
        setLoadingStage(
          parsed.fileType === 'pdf'
            ? `Enviando PDF multimodal para apuração contábil (com fallback ${openRouterConfig.model} armado)...`
            : `Enviando demonstrações estruturadas para análise (com fallback ${openRouterConfig.model} armado)...`
        );
      } else {
        setLoadingStage(
          parsed.fileType === 'pdf'
            ? 'Enviando PDF multimodal para leitura contábil e apuração via Gemini...'
            : 'Enviando demonstrações estruturadas para análise fundamentalista via Gemini...'
        );
      }

      const response = await fetch('/api/analyze', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          fileName: parsed.fileName,
          fileType: parsed.fileType,
          mimeType: parsed.mimeType,
          base64Pdf: parsed.base64Pdf,
          extractedText: parsed.extractedText,
          openRouterConfig,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      const rawBody = await response.text();
      if (response.status === 413) {
        throw new Error(
          'O arquivo enviado excede o limite de tamanho da requisição (4,5 MB na Vercel). Reduza o PDF ou envie as demonstrações em Excel (.xlsx) ou CSV.'
        );
      }
      let payload: Record<string, unknown> = {};
      try {
        payload = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        const trimmed = rawBody.trim();
        const looksLikeHtml =
          trimmed.startsWith('<!') ||
          trimmed.toLowerCase().startsWith('<html') ||
          contentType.includes('text/html');
        if (looksLikeHtml) {
          throw new Error(
            `O endpoint /api/analyze retornou HTML em vez de JSON (HTTP ${response.status}). Recarregue a página para renovar a sessão ou verifique se o servidor backend está ativo neste ambiente.`
          );
        }
        throw new Error(
          `Resposta inesperada do servidor (HTTP ${response.status}, ${contentType || 'sem content-type'}).`
        );
      }

      if (!response.ok) {
        const errMsg =
          typeof payload?.error === 'string'
            ? payload.error
            : `Erro ao processar a demonstração financeira (HTTP ${response.status}).`;
        throw new Error(errMsg);
      }

      const normalized = normalizeAnalysisResult(
        payload as Partial<FinancialAnalysisResult>
      );

      setAnalysis(normalized);
      setActiveTab('summary');
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erro inesperado ao analisar o documento.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
      setLoadingStage('');
    }
  };

  const handleLoadSample = () => {
    setErrorMessage(null);
    setAnalysis(SAMPLE_ANALYSIS_RESULT);
    setActiveTab('summary');
  };

  const handleResetToUpload = () => {
    setErrorMessage(null);
    setAnalysis(null);
    setActiveTab('summary');
    setPreView('upload');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-3.5">
          <button
            type="button"
            onClick={handleResetToUpload}
            className="text-base font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
          >
            FinSight Contábil AI
          </button>

          {analysis ? (
            <nav
              aria-label="Navegação rápida das seções"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            >
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#0F172A] ${
                    activeTab === tab.key
                      ? 'text-[#0F172A] underline decoration-2 underline-offset-8'
                      : ''
                  }`}
                >
                  {tab.shortLabel}
                </button>
              ))}
            </nav>
          ) : (
            <nav
              aria-label="Navegação inicial"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            >
              <button
                type="button"
                onClick={() => setPreView('upload')}
                className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#0F172A] ${
                  preView === 'upload'
                    ? 'text-[#0F172A] underline decoration-2 underline-offset-8'
                    : ''
                }`}
              >
                Envio de Demonstrações
              </button>
              <button
                type="button"
                onClick={() => setPreView('ai_config')}
                className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#0F172A] ${
                  preView === 'ai_config'
                    ? 'text-[#0F172A] underline decoration-2 underline-offset-8'
                    : ''
                }`}
              >
                IA &amp; Fallback (OpenRouter)
              </button>
            </nav>
          )}

          <div className="shrink-0">
            {analysis ? (
              <button
                type="button"
                onClick={handleResetToUpload}
                className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Nova Análise
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLoadSample}
                disabled={isLoading}
                className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Carregar Exemplo
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {!analysis ? (
          <div className="mx-auto max-w-7xl px-6 pt-6">
            <div
              role="tablist"
              aria-label="Configuração e Envio"
              className="mx-auto max-w-5xl flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-slate-100/80 p-1 md:hidden"
            >
              <button
                type="button"
                role="tab"
                aria-selected={preView === 'upload'}
                onClick={() => setPreView('upload')}
                className={`flex-1 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  preView === 'upload'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Envio de Demonstrações
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={preView === 'ai_config'}
                onClick={() => setPreView('ai_config')}
                className={`flex-1 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  preView === 'ai_config'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                IA &amp; Fallback (OpenRouter)
              </button>
            </div>

            {preView === 'upload' ? (
              <UploadWorkspace
                onFileSelected={handleFileSelected}
                onLoadSample={handleLoadSample}
                isLoading={isLoading}
                loadingStage={loadingStage}
                errorMessage={errorMessage}
              />
            ) : (
              <div className="mx-auto max-w-5xl py-8">
                <TabAiConfig
                  config={openRouterConfig}
                  onChange={setOpenRouterConfig}
                  onResetDefaults={() =>
                    setOpenRouterConfig(DEFAULT_OPENROUTER_CONFIG)
                  }
                />
              </div>
            )}
          </div>
        ) : (
          <div className="mx-auto max-w-7xl px-6 py-6 sm:py-8 space-y-6">
            <AuditStrip
              statements={analysis.statements}
              auditAlerts={analysis.auditAlerts}
              sourceFileName={analysis.sourceFileName}
              aiMetadata={analysis.aiMetadata}
            />

            <div
              role="tablist"
              aria-label="Abas de Análise Contábil"
              className="flex items-center gap-1 overflow-x-auto rounded-lg border border-[#E2E8F0] bg-slate-100/80 p-1"
            >
              {TABS.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex-1 min-w-fit rounded-md px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#0F172A] shadow-xs'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div role="tabpanel" className="pt-1">
              {activeTab === 'summary' && (
                <TabExecutiveSummary summary={analysis.executiveSummary} />
              )}
              {activeTab === 'indicators' && (
                <TabIndicators
                  indicators={analysis.indicators}
                  currencyUnit={analysis.statements.currencyUnit}
                  currentPeriodLabel={analysis.statements.currentPeriodLabel}
                  previousPeriodLabel={analysis.statements.previousPeriodLabel}
                />
              )}
              {activeTab === 'highlights' && (
                <TabHighlights
                  positiveHighlights={analysis.positiveHighlights}
                  attentionPoints={analysis.attentionPoints}
                />
              )}
              {activeTab === 'simulator' && (
                <TabSimulator statements={analysis.statements} />
              )}
              {activeTab === 'ai_config' && (
                <TabAiConfig
                  config={openRouterConfig}
                  onChange={setOpenRouterConfig}
                  onResetDefaults={() =>
                    setOpenRouterConfig(DEFAULT_OPENROUTER_CONFIG)
                  }
                />
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs text-slate-500">
          <span>
            FinSight Contábil AI · Padrão CPC 00/26 &amp; Metodologia Assaf Neto
          </span>
          <span>
            Uso analítico e educacional · Confira os saldos extraídos antes da
            tomada de decisão
          </span>
        </div>
      </footer>
    </div>
  );
}
