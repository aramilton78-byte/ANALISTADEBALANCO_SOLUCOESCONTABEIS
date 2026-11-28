import { ExecutiveSummary } from '../types/financial';
import { StatusBadge } from './StatusBadge';

interface TabExecutiveSummaryProps {
  summary: ExecutiveSummary;
}

export function TabExecutiveSummary({ summary }: TabExecutiveSummaryProps) {
  const paragraphs = [
    {
      index: '01',
      title: 'Saúde Operacional, Receita e Eficiência de Custos',
      text: summary.paragraph1Operational,
    },
    {
      index: '02',
      title: 'Equilíbrio Financeiro, Liquidez e Endividamento',
      text: summary.paragraph2Financial,
    },
    {
      index: '03',
      title: 'Veredito Gerencial, Risco Principal e Prioridade de Ação',
      text: summary.paragraph3Verdict,
    },
  ];

  const conclusionItems = [
    {
      label: 'Situação Atual',
      value: summary.conclusion.situacaoAtual,
    },
    {
      label: 'Principal Problema',
      value: summary.conclusion.principalProblema,
    },
    {
      label: 'Principal Risco',
      value: summary.conclusion.principalRisco,
    },
    {
      label: 'Prioridade de Correção',
      value: summary.conclusion.prioridadeCorrecao,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <article className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
          <header className="border-b border-slate-100 pb-4">
            <h2 className="text-lg font-semibold tracking-tight text-[#0F172A]">
              Diagnóstico Técnico Executivo
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Leitura direta para tomada de decisão gerencial, em três blocos
              complementares.
            </p>
          </header>

          <div className="mt-6 space-y-7">
            {paragraphs.map((item) => (
              <div key={item.index} className="space-y-2">
                <h3 className="text-sm font-semibold text-[#0F172A]">
                  <span className="font-mono text-slate-400 mr-2">
                    {item.index}.
                  </span>
                  {item.title}
                </h3>
                <p className="text-[15px] leading-relaxed text-slate-700">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </article>

        <aside className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-7">
          <header className="border-b border-slate-100 pb-4">
            <h2 className="text-lg font-semibold tracking-tight text-[#0F172A]">
              Painel de Classificação de Riscos
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Avaliação por dimensão contábil e financeira.
            </p>
          </header>

          <ul className="mt-4 divide-y divide-slate-100">
            {summary.riskClassification.map((risk) => (
              <li key={risk.dimension} className="py-4 first:pt-2 last:pb-1">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-[#0F172A]">
                    {risk.dimension}
                  </span>
                  <StatusBadge status={risk.level} />
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {risk.summary}
                </p>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <section
        aria-label="Quadro de Conclusão Executiva"
        className="rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8"
      >
        <header className="border-b border-slate-100 pb-4">
          <h2 className="text-lg font-semibold tracking-tight text-[#0F172A]">
            Quadro de Conclusão Executiva
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Síntese estratégica orientada à preservação de caixa e geração de
            valor.
          </p>
        </header>

        <dl className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {conclusionItems.map((item) => (
            <div
              key={item.label}
              className="flex flex-col border-t border-slate-200 pt-3.5"
            >
              <dt className="text-xs font-semibold tracking-wide text-slate-500">
                {item.label}
              </dt>
              <dd className="mt-2 text-sm leading-relaxed text-[#0F172A]">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
