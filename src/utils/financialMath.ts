import {
  ExtractedStatements,
  FundamentalIndicator,
  IndicatorStatus,
} from '../types/financial';

export function formatCurrency(
  value: number | null | undefined,
  unitLabel: string = 'R$'
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'N/D';
  }
  const formatted = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: Math.abs(value) < 100 ? 2 : 0,
    maximumFractionDigits: Math.abs(value) < 100 ? 2 : 0,
  }).format(value);
  return `${unitLabel} ${formatted}`;
}

export function formatNumber(
  value: number | null | undefined,
  decimals: number = 2
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'N/D';
  }
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatPercent(
  value: number | null | undefined,
  decimals: number = 1,
  includePlus: boolean = false
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'N/D';
  }
  const sign = includePlus && value > 0 ? '+' : '';
  return `${sign}${formatNumber(value, decimals)}%`;
}

export function formatRatio(
  value: number | null | undefined,
  decimals: number = 2
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'N/D';
  }
  return `${formatNumber(value, decimals)}x`;
}

export function safeDiv(a: number | null, b: number | null): number | null {
  if (a === null || b === null || b === 0) return null;
  return a / b;
}

export function calcHorizontalPct(
  curr: number | null,
  prev: number | null
): number | null {
  if (curr === null || prev === null || prev === 0) return null;
  return ((curr - prev) / Math.abs(prev)) * 100;
}

/**
 * Reconciles Gemini-returned indicators against the extracted numerical balances
 * to guarantee zero arithmetic hallucinations and strict null-propagation when
 * an essential account is missing.
 */
export function reconcileIndicators(
  statements: ExtractedStatements,
  aiIndicators: FundamentalIndicator[]
): FundamentalIndicator[] {
  const aiMap = new Map(aiIndicators.map((ind) => [ind.id, ind]));
  const unit = statements.currencyUnit || 'R$';
  const f = (v: number | null) =>
    v === null ? 'N/D' : formatNumber(v, Math.abs(v) < 100 ? 2 : 0);

  const ac = statements.ativoCirculante;
  const acPrev = statements.ativoCirculantePrev;
  const disp = statements.disponivel;
  const dispPrev = statements.disponivelPrev;
  const est = statements.estoques;
  const estPrev = statements.estoquesPrev;
  const anc = statements.ativoNaoCirculante;
  const ancPrev = statements.ativoNaoCirculantePrev;
  const imob = statements.imobilizado;
  const imobPrev = statements.imobilizadoPrev;
  const at = statements.ativoTotal;
  const atPrev = statements.ativoTotalPrev;

  const pc = statements.passivoCirculante;
  const pcPrev = statements.passivoCirculantePrev;
  const pnc = statements.passivoNaoCirculante;
  const pncPrev = statements.passivoNaoCirculantePrev;
  const pl = statements.patrimonioLiquido;
  const plPrev = statements.patrimonioLiquidoPrev;

  const rec = statements.receitaLiquida;
  const recPrev = statements.receitaLiquidaPrev;
  const lb = statements.lucroBruto;
  const lbPrev = statements.lucroBrutoPrev;
  const ebit = statements.ebit;
  const ebitPrev = statements.ebitPrev;
  const ll = statements.lucroLiquido;
  const llPrev = statements.lucroLiquidoPrev;

  const passivoExigivel =
    pc !== null && pnc !== null ? pc + pnc : null;
  const passivoExigivelPrev =
    pcPrev !== null && pncPrev !== null ? pcPrev + pncPrev : null;

  const build = (
    id: string,
    name: string,
    category: FundamentalIndicator['category'],
    unitType: FundamentalIndicator['unit'],
    val: number | null,
    prevVal: number | null,
    formula: string,
    substitution: string,
    fallbackInterpretation: string,
    classifyStatus: (v: number) => IndicatorStatus,
    missingReason: string
  ): FundamentalIndicator => {
    const ai = aiMap.get(id);
    const isMissing = val === null || Number.isNaN(val);
    return {
      id,
      name,
      category,
      value: isMissing ? null : val,
      previousValue:
        prevVal === null || Number.isNaN(prevVal) ? null : prevVal,
      unit: unitType,
      status: isMissing
        ? 'Indisponível'
        : ai?.status && ai.status !== 'Indisponível'
        ? ai.status
        : classifyStatus(val),
      interpretation: isMissing
        ? `Cálculo indisponível: ${missingReason}`
        : ai?.interpretation || fallbackInterpretation,
      formula,
      substitution: isMissing
        ? `Dados insuficientes (${missingReason})`
        : `${substitution} (em ${unit})`,
      missingReason: isMissing ? missingReason : null,
    };
  };

  // 1. Liquidez Corrente
  const lc = safeDiv(ac, pc);
  const lcPrev = safeDiv(acPrev, pcPrev);

  // 2. Liquidez Seca (strictly requires Estoques to be non-null)
  const ls = ac !== null && est !== null ? safeDiv(ac - est, pc) : null;
  const lsPrev =
    acPrev !== null && estPrev !== null
      ? safeDiv(acPrev - estPrev, pcPrev)
      : null;

  // 3. Liquidez Imediata
  const li = safeDiv(disp, pc);
  const liPrev = safeDiv(dispPrev, pcPrev);

  // 4. Capital de Giro Líquido
  const cgl = ac !== null && pc !== null ? ac - pc : null;
  const cglPrev = acPrev !== null && pcPrev !== null ? acPrev - pcPrev : null;

  // 5. Endividamento Geral (%)
  const eg =
    passivoExigivel !== null && at !== null && at !== 0
      ? (passivoExigivel / at) * 100
      : null;
  const egPrev =
    passivoExigivelPrev !== null && atPrev !== null && atPrev !== 0
      ? (passivoExigivelPrev / atPrev) * 100
      : null;

  // 6. Participação de Capital de Terceiros (%)
  const pct =
    passivoExigivel !== null && pl !== null && pl > 0
      ? (passivoExigivel / pl) * 100
      : null;
  const pctPrev =
    passivoExigivelPrev !== null && plPrev !== null && plPrev > 0
      ? (passivoExigivelPrev / plPrev) * 100
      : null;

  // 7. Imobilização do Patrimônio Líquido (%)
  // Prefer Imobilizado (or ANC when Imobilizado is not segregated, preferring Imobilizado per Assaf Neto)
  const imobBase = imob !== null ? imob : anc;
  const imobBasePrev = imobPrev !== null ? imobPrev : ancPrev;
  const imobLabel = imob !== null ? 'Imobilizado' : 'Ativo Não Circulante';
  const ipl =
    imobBase !== null && pl !== null && pl > 0
      ? (imobBase / pl) * 100
      : null;
  const iplPrev =
    imobBasePrev !== null && plPrev !== null && plPrev > 0
      ? (imobBasePrev / plPrev) * 100
      : null;

  // 8. Composição do Endividamento (%)
  const ce =
    pc !== null && passivoExigivel !== null && passivoExigivel !== 0
      ? (pc / passivoExigivel) * 100
      : null;
  const cePrev =
    pcPrev !== null && passivoExigivelPrev !== null && passivoExigivelPrev !== 0
      ? (pcPrev / passivoExigivelPrev) * 100
      : null;

  // 9. Margem Bruta (%)
  const mb = lb !== null && rec !== null && rec !== 0 ? (lb / rec) * 100 : null;
  const mbPrev =
    lbPrev !== null && recPrev !== null && recPrev !== 0
      ? (lbPrev / recPrev) * 100
      : null;

  // 10. Margem Operacional / EBIT (%)
  const mo =
    ebit !== null && rec !== null && rec !== 0 ? (ebit / rec) * 100 : null;
  const moPrev =
    ebitPrev !== null && recPrev !== null && recPrev !== 0
      ? (ebitPrev / recPrev) * 100
      : null;

  // 11. Margem Líquida (%)
  const ml = ll !== null && rec !== null && rec !== 0 ? (ll / rec) * 100 : null;
  const mlPrev =
    llPrev !== null && recPrev !== null && recPrev !== 0
      ? (llPrev / recPrev) * 100
      : null;

  // 12. ROA (%)
  const roa = ll !== null && at !== null && at !== 0 ? (ll / at) * 100 : null;
  const roaPrev =
    llPrev !== null && atPrev !== null && atPrev !== 0
      ? (llPrev / atPrev) * 100
      : null;

  // 13. ROE (%)
  const roe = ll !== null && pl !== null && pl > 0 ? (ll / pl) * 100 : null;
  const roePrev =
    llPrev !== null && plPrev !== null && plPrev > 0
      ? (llPrev / plPrev) * 100
      : null;

  return [
    build(
      'liquidez_corrente',
      'Liquidez Corrente',
      'Liquidez & Capital de Giro',
      'x',
      lc,
      lcPrev,
      'Ativo Circulante ÷ Passivo Circulante',
      `${f(ac)} ÷ ${f(pc)} = ${formatRatio(lc)}`,
      'Mede a folga financeira de curto prazo para honrar obrigações em até 12 meses.',
      (v) => (v >= 1.5 ? 'Saudável' : v >= 1.0 ? 'Atenção' : 'Crítico'),
      'Ativo Circulante ou Passivo Circulante ausente.'
    ),
    build(
      'liquidez_seca',
      'Liquidez Seca',
      'Liquidez & Capital de Giro',
      'x',
      ls,
      lsPrev,
      '(Ativo Circulante − Estoques) ÷ Passivo Circulante',
      `(${f(ac)} − ${f(est)}) ÷ ${f(pc)} = ${formatRatio(ls)}`,
      'Avalia a capacidade de pagamento imediato sem depender da venda de estoques.',
      (v) => (v >= 1.0 ? 'Saudável' : v >= 0.7 ? 'Atenção' : 'Crítico'),
      'Conta de Estoques ou Circulante não informada no Balanço.'
    ),
    build(
      'liquidez_imediata',
      'Liquidez Imediata',
      'Liquidez & Capital de Giro',
      'x',
      li,
      liPrev,
      'Disponível (Caixa e Equivalentes) ÷ Passivo Circulante',
      `${f(disp)} ÷ ${f(pc)} = ${formatRatio(li)}`,
      'Mostra quanto das dívidas de curto prazo pode ser quitado à vista com o caixa disponível.',
      (v) => (v >= 0.3 ? 'Saudável' : v >= 0.15 ? 'Atenção' : 'Crítico'),
      'Conta de Disponível/Caixa ou Passivo Circulante ausente.'
    ),
    build(
      'capital_giro_liquido',
      'Capital de Giro Líquido (CGL)',
      'Liquidez & Capital de Giro',
      'currency',
      cgl,
      cglPrev,
      'Ativo Circulante − Passivo Circulante',
      `${f(ac)} − ${f(pc)} = ${formatCurrency(cgl, unit)}`,
      'Representa a reserva de recursos de longo prazo financiando a operação corrente.',
      (v) => (v > 0 ? 'Saudável' : v === 0 ? 'Atenção' : 'Crítico'),
      'Ativo Circulante ou Passivo Circulante ausente.'
    ),
    build(
      'endividamento_geral',
      'Endividamento Geral',
      'Estrutura de Capital & Endividamento',
      '%',
      eg,
      egPrev,
      '(Passivo Circulante + Passivo Não Circulante) ÷ Ativo Total × 100',
      `(${f(pc)} + ${f(pnc)}) ÷ ${f(at)} × 100 = ${formatPercent(eg)}`,
      'Indica a parcela dos ativos totais financiada por recursos de terceiros.',
      (v) => (v <= 55 ? 'Saudável' : v <= 72 ? 'Atenção' : 'Crítico'),
      'Passivo Exigível ou Ativo Total ausente.'
    ),
    build(
      'participacao_terceiros',
      'Participação de Capital de Terceiros',
      'Estrutura de Capital & Endividamento',
      '%',
      pct,
      pctPrev,
      '(Passivo Circulante + Passivo Não Circulante) ÷ Patrimônio Líquido × 100',
      `(${f(pc)} + ${f(pnc)}) ÷ ${f(pl)} × 100 = ${formatPercent(pct)}`,
      'Compara a dependência de dívidas e obrigações em relação ao capital próprio dos sócios.',
      (v) => (v <= 120 ? 'Saudável' : v <= 200 ? 'Atenção' : 'Crítico'),
      'Passivo Exigível ou Patrimônio Líquido positivo ausente.'
    ),
    build(
      'imobilizacao_pl',
      'Imobilização do Patrimônio Líquido',
      'Estrutura de Capital & Endividamento',
      '%',
      ipl,
      iplPrev,
      `${imobLabel} ÷ Patrimônio Líquido × 100`,
      `${f(imobBase)} ÷ ${f(pl)} × 100 = ${formatPercent(ipl)}`,
      'Revela quanto do capital próprio está investido em ativos permanentes de baixa liquidez.',
      (v) => (v <= 75 ? 'Saudável' : v <= 100 ? 'Atenção' : 'Crítico'),
      'Imobilizado/Ativo Não Circulante ou Patrimônio Líquido positivo ausente.'
    ),
    build(
      'composicao_endividamento',
      'Composição do Endividamento',
      'Estrutura de Capital & Endividamento',
      '%',
      ce,
      cePrev,
      'Passivo Circulante ÷ (Passivo Circulante + Passivo Não Circulante) × 100',
      `${f(pc)} ÷ (${f(pc)} + ${f(pnc)}) × 100 = ${formatPercent(ce)}`,
      'Mede a concentração da dívida total no curto prazo (próximos 12 meses).',
      (v) => (v <= 50 ? 'Saudável' : v <= 70 ? 'Atenção' : 'Crítico'),
      'Passivo Circulante ou Passivo Não Circulante ausente.'
    ),
    build(
      'margem_bruta',
      'Margem Bruta',
      'Rentabilidade & Retorno',
      '%',
      mb,
      mbPrev,
      'Lucro Bruto ÷ Receita Líquida × 100',
      `${f(lb)} ÷ ${f(rec)} × 100 = ${formatPercent(mb)}`,
      'Mostra a eficiência produtiva ou comercial após descontar os custos diretos.',
      (v) => (v >= 30 ? 'Saudável' : v >= 18 ? 'Atenção' : 'Crítico'),
      'Lucro Bruto ou Receita Líquida ausente.'
    ),
    build(
      'margem_operacional',
      'Margem Operacional (EBIT)',
      'Rentabilidade & Retorno',
      '%',
      mo,
      moPrev,
      'EBIT (Resultado Operacional) ÷ Receita Líquida × 100',
      `${f(ebit)} ÷ ${f(rec)} × 100 = ${formatPercent(mo)}`,
      'Reflete a geração de lucro puramente operacional antes dos efeitos financeiros e tributários.',
      (v) => (v >= 12 ? 'Saudável' : v >= 5 ? 'Atenção' : 'Crítico'),
      'EBIT ou Receita Líquida ausente.'
    ),
    build(
      'margem_liquida',
      'Margem Líquida',
      'Rentabilidade & Retorno',
      '%',
      ml,
      mlPrev,
      'Lucro Líquido ÷ Receita Líquida × 100',
      `${f(ll)} ÷ ${f(rec)} × 100 = ${formatPercent(ml)}`,
      'Representa o ganho final efetivo que permanece na empresa a cada real faturado.',
      (v) => (v >= 8 ? 'Saudável' : v >= 2 ? 'Atenção' : 'Crítico'),
      'Lucro Líquido ou Receita Líquida ausente.'
    ),
    build(
      'roa',
      'ROA (Retorno sobre o Ativo)',
      'Rentabilidade & Retorno',
      '%',
      roa,
      roaPrev,
      'Lucro Líquido ÷ Ativo Total × 100',
      `${f(ll)} ÷ ${f(at)} × 100 = ${formatPercent(roa)}`,
      'Avalia a eficiência global da gestão na geração de lucro a partir da base total de ativos.',
      (v) => (v >= 6 ? 'Saudável' : v >= 2 ? 'Atenção' : 'Crítico'),
      'Lucro Líquido ou Ativo Total ausente.'
    ),
    build(
      'roe',
      'ROE (Retorno sobre o Patrimônio Líquido)',
      'Rentabilidade & Retorno',
      '%',
      roe,
      roePrev,
      'Lucro Líquido ÷ Patrimônio Líquido × 100',
      `${f(ll)} ÷ ${f(pl)} × 100 = ${formatPercent(roe)}`,
      'Mede a remuneração obtida pelos acionistas sobre o capital próprio investido.',
      (v) => (v >= 14 ? 'Saudável' : v >= 6 ? 'Atenção' : 'Crítico'),
      'Lucro Líquido ou Patrimônio Líquido positivo ausente.'
    ),
  ];
}

export interface SimulationInputs {
  revenueGrowthPct: number; // -30 to +50
  variableCostSharePct: number; // 20 to 90
  fixedCostInflationPct: number; // 0 to +20
  cdiShockPp: number; // -4.0 to +6.0
  debtAdjustment: number; // negative = amortization, positive = new debt
}

export interface SimulationOutputs {
  hasEnoughData: boolean;
  baseRevenue: number;
  projRevenue: number;
  baseOperatingCosts: number;
  projVariableCosts: number;
  projFixedCosts: number;
  projOperatingCosts: number;
  baseEbit: number;
  projEbit: number;
  baseFinExpense: number;
  projFinExpense: number;
  baseNetIncome: number;
  projNetIncome: number;
  baseNetMarginPct: number;
  projNetMarginPct: number;
  baseDebt: number;
  projGrossDebt: number;
  projNetDebt: number;
  impliedInterestRatePct: number;
  projectedInterestRatePct: number;
  interestCoverageBase: number | null;
  interestCoverageProj: number | null;
  netDebtToEbitBase: number | null;
  netDebtToEbitProj: number | null;
  effectiveTaxRatePct: number;
  impactFromRevenue: number;
  impactFromCosts: number;
  impactFromInterest: number;
  isCriticalCoverage: boolean;
  isNegativeNetIncome: boolean;
}

export function runSensitivitySimulation(
  s: ExtractedStatements,
  inputs: SimulationInputs
): SimulationOutputs {
  const baseRevenue = s.receitaLiquida ?? 0;
  const baseEbit =
    s.ebit ??
    (s.lucroBruto !== null && s.despesasOperacionais !== null
      ? s.lucroBruto - Math.abs(s.despesasOperacionais)
      : 0);
  const baseOperatingCosts = Math.max(0, baseRevenue - baseEbit);

  // Extract financial expense magnitude carefully
  const baseFinExpense =
    s.despesaFinanceira !== null
      ? Math.abs(s.despesaFinanceira)
      : s.resultadoFinanceiro !== null && s.resultadoFinanceiro < 0
      ? Math.abs(s.resultadoFinanceiro)
      : 0;
  const baseFinIncome =
    s.resultadoFinanceiro !== null && s.despesaFinanceira !== null
      ? Math.max(0, s.resultadoFinanceiro + Math.abs(s.despesaFinanceira))
      : s.resultadoFinanceiro !== null && s.resultadoFinanceiro > 0
      ? s.resultadoFinanceiro
      : 0;

  const baseNetIncome = s.lucroLiquido ?? 0;
  const baseDebt = s.dividaOnerosaBruta ?? 0;
  const baseCash = s.disponivel ?? 0;

  // Implied effective tax rate from Base Year
  const baseEbt = baseEbit - baseFinExpense + baseFinIncome;
  let effectiveTaxRate = 0.25;
  if (baseEbt > 0 && baseNetIncome <= baseEbt) {
    const implied = (baseEbt - baseNetIncome) / baseEbt;
    effectiveTaxRate = Math.min(0.34, Math.max(0, implied));
  }

  // Revenue projection
  const revFactor = 1 + inputs.revenueGrowthPct / 100;
  const projRevenue = baseRevenue * revFactor;

  // Cost & Opex elasticity split
  const varShare = inputs.variableCostSharePct / 100;
  const fixShare = 1 - varShare;
  const baseVarCosts = baseOperatingCosts * varShare;
  const baseFixCosts = baseOperatingCosts * fixShare;

  const projVariableCosts = baseVarCosts * revFactor;
  const projFixedCosts = baseFixCosts * (1 + inputs.fixedCostInflationPct / 100);
  const projOperatingCosts = projVariableCosts + projFixedCosts;

  const projEbit = projRevenue - projOperatingCosts;

  // Debt & Interest Rate shock
  const projGrossDebt = Math.max(0, baseDebt + inputs.debtAdjustment);
  const projNetDebt = projGrossDebt - baseCash;

  const impliedInterestRate =
    baseDebt > 0 && baseFinExpense > 0
      ? baseFinExpense / baseDebt
      : baseFinExpense > 0
      ? 0.125
      : 0.115;

  const projectedInterestRate = Math.max(
    0.005,
    impliedInterestRate + inputs.cdiShockPp / 100
  );

  let projFinExpense = 0;
  if (baseDebt > 0 || inputs.debtAdjustment > 0) {
    projFinExpense = projGrossDebt * projectedInterestRate;
  } else {
    projFinExpense = Math.max(
      0,
      baseFinExpense * (projectedInterestRate / impliedInterestRate)
    );
  }

  const projEbt = projEbit - projFinExpense + baseFinIncome;
  const projTaxes = projEbt > 0 ? projEbt * effectiveTaxRate : 0;
  const projNetIncome = projEbt - projTaxes;

  const baseNetMarginPct =
    baseRevenue !== 0 ? (baseNetIncome / baseRevenue) * 100 : 0;
  const projNetMarginPct =
    projRevenue !== 0 ? (projNetIncome / projRevenue) * 100 : 0;

  const interestCoverageBase =
    baseFinExpense > 0 ? baseEbit / baseFinExpense : null;
  const interestCoverageProj =
    projFinExpense > 0 ? projEbit / projFinExpense : null;

  const netDebtToEbitBase =
    baseEbit > 0 ? (baseDebt - baseCash) / baseEbit : null;
  const netDebtToEbitProj = projEbit > 0 ? projNetDebt / projEbit : null;

  // Attribution bridge on Net Income (after-tax approximate impact)
  const afterTaxFactor = projEbt > 0 ? 1 - effectiveTaxRate : 1;
  const impactFromRevenue = (projRevenue - baseRevenue) * afterTaxFactor;
  const impactFromCosts = -(projOperatingCosts - baseOperatingCosts) * afterTaxFactor;
  const impactFromInterest = -(projFinExpense - baseFinExpense) * afterTaxFactor;

  return {
    hasEnoughData: s.receitaLiquida !== null && s.lucroLiquido !== null,
    baseRevenue,
    projRevenue,
    baseOperatingCosts,
    projVariableCosts,
    projFixedCosts,
    projOperatingCosts,
    baseEbit,
    projEbit,
    baseFinExpense,
    projFinExpense,
    baseNetIncome,
    projNetIncome,
    baseNetMarginPct,
    projNetMarginPct,
    baseDebt,
    projGrossDebt,
    projNetDebt,
    impliedInterestRatePct: impliedInterestRate * 100,
    projectedInterestRatePct: projectedInterestRate * 100,
    interestCoverageBase,
    interestCoverageProj,
    netDebtToEbitBase,
    netDebtToEbitProj,
    effectiveTaxRatePct: effectiveTaxRate * 100,
    impactFromRevenue,
    impactFromCosts,
    impactFromInterest,
    isCriticalCoverage:
      interestCoverageProj !== null && interestCoverageProj < 1.5,
    isNegativeNetIncome: projNetIncome < 0,
  };
}
