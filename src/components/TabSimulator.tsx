import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ExtractedStatements } from '../types/financial';
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatRatio,
  runSensitivitySimulation,
  SimulationInputs,
} from '../utils/financialMath';

interface TabSimulatorProps {
  statements: ExtractedStatements;
}

const DEFAULT_INPUTS: SimulationInputs = {
  revenueGrowthPct: 0,
  variableCostSharePct: 65,
  fixedCostInflationPct: 0,
  cdiShockPp: 0,
  debtAdjustment: 0,
};

export function TabSimulator({ statements }: TabSimulatorProps) {
  const [inputs, setInputs] = useState<SimulationInputs>(DEFAULT_INPUTS);
  const unit = statements.currencyUnit || 'R$';

  const sim = useMemo(
    () => runSensitivitySimulation(statements, inputs),
    [statements, inputs]
  );

  const resetInputs = () => setInputs(DEFAULT_INPUTS);

  const comparisonChartData = useMemo(
    () => [
      {
        metric: 'Receita Líq.',
        Base: Math.round(sim.baseRevenue),
        Projetado: Math.round(sim.projRevenue),
      },
      {
        metric: 'EBIT',
        Base: Math.round(sim.baseEbit),
        Projetado: Math.round(sim.projEbit),
      },
      {
        metric: 'Desp. Fin.',
        Base: Math.round(sim.baseFinExpense),
        Projetado: Math.round(sim.projFinExpense),
      },
      {
        metric: 'Lucro Líq.',
        Base: Math.round(sim.baseNetIncome),
        Projetado: Math.round(sim.projNetIncome),
      },
    ],
    [sim]
  );

  const impactBridgeData = useMemo(
    () => [
      {
        factor: 'Efeito Receita',
        valor: Math.round(sim.impactFromRevenue),
      },
      {
        factor: 'Efeito Custos/Desp.',
        valor: Math.round(sim.impactFromCosts),
      },
      {
        factor: 'Efeito Juros/Dívida',
        valor: Math.round(sim.impactFromInterest),
      },
      {
        factor: 'Variação Lucro Líq.',
        valor: Math.round(sim.projNetIncome - sim.baseNetIncome),
      },
    ],
    [sim]
  );

  if (!sim.hasEnoughData) {
    return (
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-8">
        <h2 className="text-lg font-semibold text-[#0F172A]">
          Simulador de Projeções &amp; Sensibilidade Indisponível
        </h2>
        <p className="mt-2 text-sm text-slate-600 max-w-2xl">
          O documento enviado não apresentou Receita Líquida e Lucro Líquido
          estruturados suficientes para parametrizar o ano-base da simulação.
        </p>
      </section>
    );
  }

  const coverageRatio = sim.interestCoverageProj;
  const coverageProgressPct =
    coverageRatio === null
      ? 100
      : Math.min(100, Math.max(0, (coverageRatio / 5) * 100));

  const comparativeCards = [
    {
      label: 'Receita Líquida Projetada',
      base: formatCurrency(sim.baseRevenue, unit),
      proj: formatCurrency(sim.projRevenue, unit),
      delta:
        sim.baseRevenue !== 0
          ? formatPercent(
              ((sim.projRevenue - sim.baseRevenue) / Math.abs(sim.baseRevenue)) *
                100,
              1,
              true
            )
          : '0,0%',
      positiveIsGood: true,
      rawDelta: sim.projRevenue - sim.baseRevenue,
    },
    {
      label: 'EBIT Projetado',
      base: formatCurrency(sim.baseEbit, unit),
      proj: formatCurrency(sim.projEbit, unit),
      delta:
        sim.baseEbit !== 0
          ? formatPercent(
              ((sim.projEbit - sim.baseEbit) / Math.abs(sim.baseEbit)) * 100,
              1,
              true
            )
          : '0,0%',
      positiveIsGood: true,
      rawDelta: sim.projEbit - sim.baseEbit,
    },
    {
      label: 'Despesa Financeira Projetada',
      base: formatCurrency(sim.baseFinExpense, unit),
      proj: formatCurrency(sim.projFinExpense, unit),
      delta:
        sim.baseFinExpense !== 0
          ? formatPercent(
              ((sim.projFinExpense - sim.baseFinExpense) /
                Math.abs(sim.baseFinExpense)) *
                100,
              1,
              true
            )
          : '0,0%',
      positiveIsGood: false,
      rawDelta: sim.projFinExpense - sim.baseFinExpense,
    },
    {
      label: 'Lucro Líquido Projetado',
      base: formatCurrency(sim.baseNetIncome, unit),
      proj: formatCurrency(sim.projNetIncome, unit),
      delta:
        sim.baseNetIncome !== 0
          ? formatPercent(
              ((sim.projNetIncome - sim.baseNetIncome) /
                Math.abs(sim.baseNetIncome)) *
                100,
              1,
              true
            )
          : '0,0%',
      positiveIsGood: true,
      rawDelta: sim.projNetIncome - sim.baseNetIncome,
    },
    {
      label: 'Margem Líquida Projetada',
      base: formatPercent(sim.baseNetMarginPct, 1),
      proj: formatPercent(sim.projNetMarginPct, 1),
      delta: `${sim.projNetMarginPct - sim.baseNetMarginPct > 0 ? '+' : ''}${formatNumber(
        sim.projNetMarginPct - sim.baseNetMarginPct,
        1
      )} p.p.`,
      positiveIsGood: true,
      rawDelta: sim.projNetMarginPct - sim.baseNetMarginPct,
    },
  ];

  const isDirty =
    inputs.revenueGrowthPct !== DEFAULT_INPUTS.revenueGrowthPct ||
    inputs.variableCostSharePct !== DEFAULT_INPUTS.variableCostSharePct ||
    inputs.fixedCostInflationPct !== DEFAULT_INPUTS.fixedCostInflationPct ||
    inputs.cdiShockPp !== DEFAULT_INPUTS.cdiShockPp ||
    inputs.debtAdjustment !== DEFAULT_INPUTS.debtAdjustment;

  return (
    <div className="space-y-6">
      {(sim.isNegativeNetIncome || sim.isCriticalCoverage) && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50/80 p-4 text-sm text-[#DC2626]"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              Alerta Crítico de Sensibilidade Financeira
            </p>
            <p className="mt-1 text-red-700">
              {sim.isNegativeNetIncome &&
                'A combinação de premissas projetadas leva o Lucro Líquido ao campo negativo (prejuízo). '}
              {sim.isCriticalCoverage &&
                `O Índice de Cobertura de Juros caiu para ${formatRatio(
                  coverageRatio,
                  2
                )} (abaixo do limite prudencial de 1,50x), indicando risco elevado de insolvência operacional para o serviço da dívida.`}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <aside className="lg:col-span-4 rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <SlidersHorizontal
                className="h-4 w-4 text-slate-600"
                aria-hidden="true"
              />
              <h2 className="text-base font-semibold text-[#0F172A]">
                Parâmetros do Cenário
              </h2>
            </div>
            <button
              type="button"
              onClick={resetInputs}
              disabled={!isDirty}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Resetar</span>
            </button>
          </div>

          <div className="mt-5 space-y-6">
            <div>
              <div className="flex items-center justify-between text-sm">
                <label
                  htmlFor="sim-revenue"
                  className="font-medium text-[#0F172A]"
                >
                  Variação na Receita Líquida
                </label>
                <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                  {formatPercent(inputs.revenueGrowthPct, 1, true)}
                </span>
              </div>
              <input
                id="sim-revenue"
                type="range"
                min={-30}
                max={50}
                step={0.5}
                value={inputs.revenueGrowthPct}
                onChange={(e) =>
                  setInputs((prev) => ({
                    ...prev,
                    revenueGrowthPct: Number(e.target.value),
                  }))
                }
                className="mt-2.5 w-full cursor-pointer"
              />
              <div className="mt-1 flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                <span>-30%</span>
                <span>0%</span>
                <span>+50%</span>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5 space-y-4">
              <div>
                <div className="flex items-center justify-between text-sm">
                  <label
                    htmlFor="sim-var-cost"
                    className="font-medium text-[#0F172A]"
                  >
                    Parcela de Custos/Desp. Variáveis
                  </label>
                  <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                    {inputs.variableCostSharePct}%
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  Variáveis: {inputs.variableCostSharePct}% · Fixos:{' '}
                  {100 - inputs.variableCostSharePct}%
                </p>
                <input
                  id="sim-var-cost"
                  type="range"
                  min={20}
                  max={90}
                  step={5}
                  value={inputs.variableCostSharePct}
                  onChange={(e) =>
                    setInputs((prev) => ({
                      ...prev,
                      variableCostSharePct: Number(e.target.value),
                    }))
                  }
                  className="mt-2 w-full cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-sm">
                  <label
                    htmlFor="sim-fixed-inf"
                    className="font-medium text-[#0F172A]"
                  >
                    Inflação s/ Custos &amp; Desp. Fixas
                  </label>
                  <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                    {formatPercent(inputs.fixedCostInflationPct, 1, true)}
                  </span>
                </div>
                <input
                  id="sim-fixed-inf"
                  type="range"
                  min={0}
                  max={20}
                  step={0.5}
                  value={inputs.fixedCostInflationPct}
                  onChange={(e) =>
                    setInputs((prev) => ({
                      ...prev,
                      fixedCostInflationPct: Number(e.target.value),
                    }))
                  }
                  className="mt-2 w-full cursor-pointer"
                />
                <div className="mt-1 flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                  <span>0%</span>
                  <span>+10%</span>
                  <span>+20%</span>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5">
              <div className="flex items-center justify-between text-sm">
                <label
                  htmlFor="sim-cdi"
                  className="font-medium text-[#0F172A]"
                >
                  Choque na Taxa Básica / CDI
                </label>
                <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                  {inputs.cdiShockPp > 0 ? '+' : ''}
                  {formatNumber(inputs.cdiShockPp, 2)} p.p.
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                Taxa implícita base: {formatPercent(sim.impliedInterestRatePct, 1)} →
                Projetada: {formatPercent(sim.projectedInterestRatePct, 1)}
              </p>
              <input
                id="sim-cdi"
                type="range"
                min={-4}
                max={6}
                step={0.25}
                value={inputs.cdiShockPp}
                onChange={(e) =>
                  setInputs((prev) => ({
                    ...prev,
                    cdiShockPp: Number(e.target.value),
                  }))
                }
                className="mt-2 w-full cursor-pointer"
              />
              <div className="mt-1 flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                <span>-4,0 p.p.</span>
                <span>0,0</span>
                <span>+6,0 p.p.</span>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5">
              <label
                htmlFor="sim-debt"
                className="block text-sm font-medium text-[#0F172A]"
              >
                Amortização (−) ou Nova Dívida (+) ({unit})
              </label>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                Dívida Onerosa Base: {formatCurrency(sim.baseDebt, unit)}
              </p>
              <input
                id="sim-debt"
                type="number"
                step={Math.max(1, Math.round((sim.baseDebt || 1000) / 20))}
                value={inputs.debtAdjustment}
                onChange={(e) =>
                  setInputs((prev) => ({
                    ...prev,
                    debtAdjustment: Number(e.target.value) || 0,
                  }))
                }
                className="mt-2 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-sm text-[#0F172A] tabular-nums focus:border-slate-900 focus:bg-white focus:outline-none"
              />
              {sim.baseDebt > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setInputs((p) => ({
                        ...p,
                        debtAdjustment: -Math.round(sim.baseDebt * 0.5),
                      }))
                    }
                    className="rounded border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    −50% Dívida
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setInputs((p) => ({
                        ...p,
                        debtAdjustment: -Math.round(sim.baseDebt),
                      }))
                    }
                    className="rounded border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Quitar 100%
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setInputs((p) => ({
                        ...p,
                        debtAdjustment: Math.round(sim.baseDebt * 0.25),
                      }))
                    }
                    className="rounded border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    +25% Captação
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>

        <div className="lg:col-span-8 space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {comparativeCards.map((card) => {
              const isNeutral = Math.abs(card.rawDelta) < 0.001;
              const isGood = card.positiveIsGood
                ? card.rawDelta > 0
                : card.rawDelta < 0;

              return (
                <div
                  key={card.label}
                  className="rounded-xl border border-[#E2E8F0] bg-white p-4"
                >
                  <p className="text-xs font-medium text-slate-500">
                    {card.label}
                  </p>
                  <p className="mt-2 font-mono text-xl font-semibold text-[#0F172A] tabular-nums">
                    {card.proj}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs font-mono tabular-nums border-t border-slate-100 pt-2">
                    <span className="text-slate-500">Base: {card.base}</span>
                    <span
                      className={`font-medium ${
                        isNeutral
                          ? 'text-slate-400'
                          : isGood
                          ? 'text-[#059669]'
                          : 'text-[#DC2626]'
                      }`}
                    >
                      {card.delta}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <section
            aria-label="Termômetro de Risco de Endividamento"
            className="rounded-xl border border-[#E2E8F0] bg-white p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#0F172A]">
                  Termômetro de Risco de Endividamento
                </h3>
                <p className="text-xs text-slate-500">
                  Capacidade de serviço da dívida sob as premissas simuladas
                  (alíquota efetiva implícita de {formatPercent(sim.effectiveTaxRatePct, 1)}).
                </p>
              </div>
              {sim.isCriticalCoverage ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-[#DC2626]">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  Cobertura Crítica (&lt; 1,50x)
                </span>
              ) : coverageRatio !== null && coverageRatio < 2.5 ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-[#D97706]">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  Zona de Atenção (1,50x – 2,50x)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-[#059669]">
                  Folga Confortável (&ge; 2,50x)
                </span>
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="border-t border-slate-100 pt-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-slate-500">
                    Índice de Cobertura de Juros (EBIT ÷ Desp. Fin.)
                  </span>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    Base: {formatRatio(sim.interestCoverageBase, 2)}
                  </span>
                </div>
                <p
                  className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
                    sim.isCriticalCoverage
                      ? 'text-[#DC2626]'
                      : coverageRatio !== null && coverageRatio < 2.5
                      ? 'text-[#D97706]'
                      : 'text-[#059669]'
                  }`}
                >
                  {formatRatio(coverageRatio, 2)}
                </p>

                <div className="mt-3 relative h-2.5 w-full overflow-hidden rounded bg-slate-100">
                  <div
                    className={`h-full transition-all duration-150 ${
                      sim.isCriticalCoverage
                        ? 'bg-[#DC2626]'
                        : coverageRatio !== null && coverageRatio < 2.5
                        ? 'bg-[#D97706]'
                        : 'bg-[#059669]'
                    }`}
                    style={{ width: `${coverageProgressPct}%` }}
                  />
                  <div
                    title="Limite prudencial: 1,50x"
                    className="absolute top-0 bottom-0 w-0.5 bg-[#0F172A]"
                    style={{ left: '30%' }}
                  />
                </div>
                <div className="mt-1.5 flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                  <span>0,0x</span>
                  <span className="text-slate-600 font-medium">
                    1,5x (Crítico)
                  </span>
                  <span>5,0x+</span>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-slate-500">
                    Alavancagem (Dívida Líquida ÷ EBIT)
                  </span>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    Base: {formatRatio(sim.netDebtToEbitBase, 2)}
                  </span>
                </div>
                <p className="mt-1.5 font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
                  {formatRatio(sim.netDebtToEbitProj, 2)}
                </p>
                <p className="mt-2 text-xs text-slate-500 font-mono tabular-nums">
                  Dívida Bruta Proj.: {formatCurrency(sim.projGrossDebt, unit)} ·
                  Dívida Líq. Proj.: {formatCurrency(sim.projNetDebt, unit)}
                </p>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <section className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <h3 className="text-sm font-semibold text-[#0F172A]">
                Cenário Base vs. Cenário Projetado ({unit})
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Comparação direta das principais linhas da DRE.
              </p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={comparisonChartData}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#E2E8F0"
                    />
                    <XAxis
                      dataKey="metric"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      axisLine={{ stroke: '#E2E8F0' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      width={58}
                    />
                    <Tooltip
                      formatter={(val) =>
                        formatCurrency(typeof val === 'number' ? val : Number(val ?? 0), unit)
                      }
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <ReferenceLine y={0} stroke="#94A3B8" />
                    <Bar
                      dataKey="Base"
                      fill="#CBD5E1"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={32}
                    />
                    <Bar
                      dataKey="Projetado"
                      fill="#0F172A"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={32}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <h3 className="text-sm font-semibold text-[#0F172A]">
                Impacto na Última Linha — Lucro Líquido ({unit})
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Decomposição da variação do lucro por alavanca simulada.
              </p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={impactBridgeData}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#E2E8F0"
                    />
                    <XAxis
                      dataKey="factor"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      axisLine={{ stroke: '#E2E8F0' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      width={58}
                    />
                    <Tooltip
                      formatter={(val) => [
                        formatCurrency(typeof val === 'number' ? val : Number(val ?? 0), unit),
                        'Impacto',
                      ]}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <ReferenceLine y={0} stroke="#64748B" />
                    <Bar dataKey="valor" radius={[4, 4, 0, 0]} maxBarSize={36}>
                      {impactBridgeData.map((entry, idx) => (
                        <Cell
                          key={`cell-${idx}`}
                          fill={
                            entry.valor > 0
                              ? '#059669'
                              : entry.valor < 0
                              ? '#DC2626'
                              : '#94A3B8'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
