export type RiskLevel = 'Baixo' | 'Moderado' | 'Elevado' | 'Crítico';
export type IndicatorStatus = 'Saudável' | 'Atenção' | 'Crítico' | 'Indisponível';

export interface FinancialLineItem {
  key: string;
  label: string;
  group: 'Ativo' | 'Passivo e PL' | 'DRE';
  currentValue: number | null;
  previousValue: number | null;
  horizontalChangePct: number | null;
  verticalShareCurrentPct: number | null;
  verticalSharePreviousPct: number | null;
}

export interface ExtractedStatements {
  companyName: string;
  sector: string;
  currentPeriodLabel: string;
  previousPeriodLabel: string | null;
  currencyUnit: string; // e.g., "R$ mil" or "R$"
  unitMultiplierToBRL: number; // e.g., 1000 if "R$ mil", 1 if "R$"
  hasPreviousPeriod: boolean;
  // Balanço Patrimonial — Ativo
  ativoTotal: number | null;
  ativoTotalPrev: number | null;
  ativoCirculante: number | null;
  ativoCirculantePrev: number | null;
  disponivel: number | null;
  disponivelPrev: number | null;
  clientes: number | null;
  clientesPrev: number | null;
  estoques: number | null;
  estoquesPrev: number | null;
  ativoNaoCirculante: number | null;
  ativoNaoCirculantePrev: number | null;
  imobilizado: number | null;
  imobilizadoPrev: number | null;
  // Balanço Patrimonial — Passivo & PL
  passivoCirculante: number | null;
  passivoCirculantePrev: number | null;
  passivoNaoCirculante: number | null;
  passivoNaoCirculantePrev: number | null;
  dividaOnerosaBruta: number | null;
  dividaOnerosaBrutaPrev: number | null;
  patrimonioLiquido: number | null;
  patrimonioLiquidoPrev: number | null;
  // DRE
  receitaLiquida: number | null;
  receitaLiquidaPrev: number | null;
  custosCmv: number | null; // stored as negative or magnitude; normalized in UI
  custosCmvPrev: number | null;
  lucroBruto: number | null;
  lucroBrutoPrev: number | null;
  despesasOperacionais: number | null;
  despesasOperacionaisPrev: number | null;
  ebit: number | null;
  ebitPrev: number | null;
  resultadoFinanceiro: number | null;
  resultadoFinanceiroPrev: number | null;
  despesaFinanceira: number | null; // magnitude >= 0 if available
  despesaFinanceiraPrev: number | null;
  lucroLiquido: number | null;
  lucroLiquidoPrev: number | null;
  // Complete structured table for audit drawer
  lineItems: FinancialLineItem[];
}

export interface AuditAlert {
  severity: 'info' | 'warning' | 'critical';
  field: string;
  message: string;
}

export interface RiskDimension {
  dimension: 'Liquidez' | 'Operacional' | 'Patrimonial' | 'Endividamento' | 'Rentabilidade';
  level: RiskLevel;
  summary: string;
}

export interface ExecutiveConclusion {
  situacaoAtual: string;
  principalProblema: string;
  principalRisco: string;
  prioridadeCorrecao: string;
}

export interface ExecutiveSummary {
  paragraph1Operational: string;
  paragraph2Financial: string;
  paragraph3Verdict: string;
  riskClassification: RiskDimension[];
  conclusion: ExecutiveConclusion;
}

export type IndicatorCategory =
  | 'Liquidez & Capital de Giro'
  | 'Estrutura de Capital & Endividamento'
  | 'Rentabilidade & Retorno';

export interface FundamentalIndicator {
  id: string;
  name: string;
  category: IndicatorCategory;
  value: number | null;
  previousValue: number | null;
  unit: 'x' | '%' | 'currency';
  status: IndicatorStatus;
  interpretation: string;
  formula: string;
  substitution: string;
  missingReason?: string | null;
}

export interface PositiveHighlight {
  title: string;
  accountLine: string;
  horizontalVariation: string;
  verticalShare: string;
  financialImpact: string;
  explanation: string;
}

export interface AttentionPoint {
  title: string;
  accountLine: string;
  severity: 'Atenção' | 'Crítico';
  horizontalVariation: string;
  verticalShare: string;
  diagnosis: string;
  practicalRecommendation: string;
}

export interface OpenRouterConfig {
  enabled: boolean;
  mode: 'fallback' | 'direct';
  apiKey: string;
  model: string;
  baseUrl: string;
  temperature: number;
  maxTokens: number;
  siteUrl: string;
  appTitle: string;
}

export interface AiExecutionMetadata {
  provider: 'gemini' | 'openrouter';
  model: string;
  fallbackTriggered: boolean;
  primaryError?: string | null;
}

export interface FinancialAnalysisResult {
  sourceFileName: string;
  analyzedAt: string;
  aiMetadata?: AiExecutionMetadata;
  statements: ExtractedStatements;
  auditAlerts: AuditAlert[];
  executiveSummary: ExecutiveSummary;
  indicators: FundamentalIndicator[];
  positiveHighlights: PositiveHighlight[];
  attentionPoints: AttentionPoint[];
}
