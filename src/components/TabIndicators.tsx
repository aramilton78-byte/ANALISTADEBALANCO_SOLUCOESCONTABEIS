import { useState } from 'react';
import { Calculator, ChevronDown, ChevronUp } from 'lucide-react';
import {
  FundamentalIndicator,
  IndicatorCategory,
} from '../types/financial';
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatRatio,
} from '../utils/financialMath';
import { StatusBadge } from './StatusBadge';

interface TabIndicatorsProps {
  indicators: FundamentalIndicator[];
  currencyUnit: string;
  currentPeriodLabel: string;
  previousPeriodLabel: string | null;
}

const CATEGORIES: Array<{
  key: IndicatorCategory;
  subtitle: string;
}> = [
  {
    key: 'Liquidez & Capital de Giro',
    subtitle:
      'Capacidade de pagamento de curto prazo e folga financeira operacional.',
  },
  {
    key: 'Estrutura de Capital & Endividamento',
    subtitle:
      'Proporção de recursos de terceiros, perfil de vencimento e imobilização do capital próprio.',
  },
  {
    key: 'Rentabilidade & Retorno',
    subtitle:
      'Eficiência em converter receita em lucro e retorno gerado sobre ativos e patrimônio.',
  },
];

export function TabIndicators({
  indicators,
  currencyUnit,
  currentPeriodLabel,
  previousPeriodLabel,
}: TabIndicatorsProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleMemory = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const formatIndicatorVal = (
    val: number | null,
    unit: FundamentalIndicator['unit']
  ) => {
    if (val === null) return 'N/D';
    if (unit === 'x') return formatRatio(val, 2);
    if (unit === '%') return formatPercent(val, 1);
    return formatCurrency(val, currencyUnit);
  };

  const formatDelta = (ind: FundamentalIndicator) => {
    if (ind.value === null || ind.previousValue === null) return null;
    const diff = ind.value - ind.previousValue;
    const sign = diff > 0 ? '+' : '';
    if (ind.unit === 'x') return `${sign}${formatNumber(diff, 2)}x`;
    if (ind.unit === '%') return `${sign}${formatNumber(diff, 1)} p.p.`;
    return `${sign}${formatCurrency(diff, currencyUnit)}`;
  };

  return (
    <div className="space-y-10">
      {CATEGORIES.map((cat) => {
        const items = indicators.filter((ind) => ind.category === cat.key);
        if (items.length === 0) return null;

        return (
          <section key={cat.key} aria-label={cat.key}>
            <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-[#0F172A]">
                  {cat.key}
                </h2>
                <p className="text-sm text-slate-500">{cat.subtitle}</p>
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                Exercício {currentPeriodLabel}
                {previousPeriodLabel ? ` · Comparativo ${previousPeriodLabel}` : ''}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {items.map((ind) => {
                const isExpanded = Boolean(expandedIds[ind.id]);
                const deltaStr = formatDelta(ind);

                return (
                  <article
                    key={ind.id}
                    className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-slate-300"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-sm font-semibold text-[#0F172A] leading-snug">
                          {ind.name}
                        </h3>
                        <StatusBadge status={ind.status} />
                      </div>

                      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
                        <span
                          className={`font-mono text-2xl font-semibold tracking-tight tabular-nums ${
                            ind.value === null
                              ? 'text-slate-400'
                              : 'text-[#0F172A]'
                          }`}
                        >
                          {formatIndicatorVal(ind.value, ind.unit)}
                        </span>

                        {ind.previousValue !== null && (
                          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                            <span>
                              {previousPeriodLabel || 'Ant.'}:{' '}
                              {formatIndicatorVal(ind.previousValue, ind.unit)}
                            </span>
                            {deltaStr && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-slate-700 font-medium">
                                  {deltaStr}
                                </span>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-slate-600">
                        {ind.interpretation}
                      </p>
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => toggleMemory(ind.id)}
                        aria-expanded={isExpanded}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0F172A] transition-colors cursor-pointer"
                      >
                        <Calculator
                          className="h-3.5 w-3.5 text-slate-400"
                          aria-hidden="true"
                        />
                        <span>
                          {isExpanded
                            ? 'Ocultar memória de cálculo'
                            : 'Ver memória de cálculo'}
                        </span>
                        {isExpanded ? (
                          <ChevronUp
                            className="h-3.5 w-3.5 text-slate-400"
                            aria-hidden="true"
                          />
                        ) : (
                          <ChevronDown
                            className="h-3.5 w-3.5 text-slate-400"
                            aria-hidden="true"
                          />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="mt-3 space-y-2 border-t border-dashed border-slate-200 pt-3 text-xs">
                          <div>
                            <span className="font-medium text-slate-500 block">
                              Fórmula
                            </span>
                            <code className="mt-0.5 block font-mono text-slate-800">
                              {ind.formula}
                            </code>
                          </div>
                          <div>
                            <span className="font-medium text-slate-500 block">
                              Substituição Numérica
                            </span>
                            <code className="mt-0.5 block font-mono text-[#0F172A] tabular-nums">
                              {ind.substitution}
                            </code>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
