import { AlertTriangle, ArrowUpRight, TrendingUp } from 'lucide-react';
import { AttentionPoint, PositiveHighlight } from '../types/financial';
import { StatusBadge } from './StatusBadge';

interface TabHighlightsProps {
  positiveHighlights: PositiveHighlight[];
  attentionPoints: AttentionPoint[];
}

export function TabHighlights({
  positiveHighlights,
  attentionPoints,
}: TabHighlightsProps) {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 items-start">
      <section aria-label="Destaques Positivos — Alavancas de Valor" className="space-y-4">
        <header className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2.5">
            <TrendingUp className="h-4 w-4 text-[#059669]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#0F172A]">
              Destaques Positivos (Alavancas de Valor)
            </h2>
          </div>
          <span className="text-xs font-medium text-[#059669] tabular-nums">
            {positiveHighlights.length} registros
          </span>
        </header>

        <div className="space-y-4">
          {positiveHighlights.map((item, idx) => (
            <article
              key={`${item.title}-${idx}`}
              className="rounded-xl border border-emerald-200/90 bg-white p-5 sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#059669]">
                    {item.accountLine}
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-[#0F172A]">
                    {item.title}
                  </h3>
                </div>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 text-[#059669] mt-0.5"
                  aria-hidden="true"
                />
              </div>

              <div className="mt-4 space-y-1.5 border-y border-slate-100 py-3 text-xs font-mono tabular-nums">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-slate-500 font-sans">Variação Horizontal</span>
                  <span className="font-medium text-[#0F172A]">
                    {item.horizontalVariation}
                  </span>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-slate-500 font-sans">Participação Vertical</span>
                  <span className="text-slate-700">{item.verticalShare}</span>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-slate-500 font-sans">Impacto Financeiro</span>
                  <span className="font-semibold text-[#059669]">
                    {item.financialImpact}
                  </span>
                </div>
              </div>

              <p className="mt-3.5 text-sm leading-relaxed text-slate-600">
                {item.explanation}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section aria-label="Pontos de Atenção e Fragilidades" className="space-y-4">
        <header className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#0F172A]">
              Pontos de Atenção &amp; Fragilidades
            </h2>
          </div>
          <span className="text-xs font-medium text-[#D97706] tabular-nums">
            {attentionPoints.length} registros
          </span>
        </header>

        <div className="space-y-4">
          {attentionPoints.map((item, idx) => {
            const isCritical = item.severity === 'Crítico';
            return (
              <article
                key={`${item.title}-${idx}`}
                className={`rounded-xl border bg-white p-5 sm:p-6 ${
                  isCritical ? 'border-red-200/90' : 'border-amber-200/90'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p
                      className={`text-xs font-medium ${
                        isCritical ? 'text-[#DC2626]' : 'text-[#D97706]'
                      }`}
                    >
                      {item.accountLine}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-[#0F172A]">
                      {item.title}
                    </h3>
                  </div>
                  <StatusBadge status={item.severity} />
                </div>

                <div className="mt-4 space-y-1.5 border-y border-slate-100 py-3 text-xs font-mono tabular-nums">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-slate-500 font-sans">Variação Horizontal</span>
                    <span className="font-medium text-[#0F172A]">
                      {item.horizontalVariation}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-slate-500 font-sans">Participação Vertical</span>
                    <span className="text-slate-700">{item.verticalShare}</span>
                  </div>
                </div>

                <p className="mt-3.5 text-sm leading-relaxed text-slate-600">
                  {item.diagnosis}
                </p>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    Recomendação Prática
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">
                    {item.practicalRecommendation}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
