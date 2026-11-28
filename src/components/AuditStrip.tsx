import { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Info,
  ShieldAlert,
  Table2,
} from 'lucide-react';
import {
  AiExecutionMetadata,
  AuditAlert,
  ExtractedStatements,
} from '../types/financial';
import {
  calcHorizontalPct,
  formatCurrency,
  formatPercent,
} from '../utils/financialMath';

interface AuditStripProps {
  statements: ExtractedStatements;
  auditAlerts: AuditAlert[];
  sourceFileName: string;
  aiMetadata?: AiExecutionMetadata;
}

export function AuditStrip({
  statements,
  auditAlerts,
  sourceFileName,
  aiMetadata,
}: AuditStripProps) {
  const [showStatementsTable, setShowStatementsTable] = useState(false);

  const unit = statements.currencyUnit || 'R$';
  const ativoAh = calcHorizontalPct(
    statements.ativoTotal,
    statements.ativoTotalPrev
  );
  const recAh = calcHorizontalPct(
    statements.receitaLiquida,
    statements.receitaLiquidaPrev
  );
  const llAh = calcHorizontalPct(
    statements.lucroLiquido,
    statements.lucroLiquidoPrev
  );

  const warningOrCriticalAlerts = auditAlerts.filter(
    (a) => a.severity === 'warning' || a.severity === 'critical'
  );
  const infoAlerts = auditAlerts.filter((a) => a.severity === 'info');

  const groups: Array<'Ativo' | 'Passivo e PL' | 'DRE'> = [
    'Ativo',
    'Passivo e PL',
    'DRE',
  ];

  return (
    <section
      aria-label="Conferência de dados contábeis extraídos"
      className="rounded-xl border border-[#E2E8F0] bg-white"
    >
      <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
            <span>Conferência de Dados Extraídos</span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-xs" title={sourceFileName}>
              {sourceFileName}
            </span>
            <span aria-hidden="true">·</span>
            <span>Unidade: {unit}</span>
            {aiMetadata && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    aiMetadata.fallbackTriggered
                      ? 'font-medium text-[#059669]'
                      : 'text-slate-500'
                  }
                >
                  {aiMetadata.fallbackTriggered
                    ? `Fallback OpenRouter ativo (${aiMetadata.model})`
                    : aiMetadata.provider === 'openrouter'
                    ? `OpenRouter (${aiMetadata.model})`
                    : `Gemini (${aiMetadata.model})`}
                </span>
              </>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-lg font-semibold text-[#0F172A] tracking-tight">
              {statements.companyName}
            </h1>
            <span className="text-sm text-slate-500">
              {statements.previousPeriodLabel
                ? `${statements.currentPeriodLabel} vs. ${statements.previousPeriodLabel}`
                : statements.currentPeriodLabel}
            </span>
          </div>
          {statements.sector && (
            <p className="mt-0.5 text-xs text-slate-500">{statements.sector}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:gap-8 shrink-0">
          <div>
            <p className="text-xs text-slate-500">
              Ativo Total ({statements.currentPeriodLabel})
            </p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                {formatCurrency(statements.ativoTotal, unit)}
              </span>
              {ativoAh !== null && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    ativoAh >= 0 ? 'text-[#059669]' : 'text-[#DC2626]'
                  }`}
                >
                  {formatPercent(ativoAh, 1, true)}
                </span>
              )}
            </div>
          </div>

          <div>
            <p className="text-xs text-slate-500">
              Receita Líquida ({statements.currentPeriodLabel})
            </p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                {formatCurrency(statements.receitaLiquida, unit)}
              </span>
              {recAh !== null && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    recAh >= 0 ? 'text-[#059669]' : 'text-[#DC2626]'
                  }`}
                >
                  {formatPercent(recAh, 1, true)}
                </span>
              )}
            </div>
          </div>

          <div>
            <p className="text-xs text-slate-500">
              Lucro Líquido ({statements.currentPeriodLabel})
            </p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span
                className={`font-mono text-base font-semibold tabular-nums ${
                  (statements.lucroLiquido ?? 0) < 0
                    ? 'text-[#DC2626]'
                    : 'text-[#0F172A]'
                }`}
              >
                {formatCurrency(statements.lucroLiquido, unit)}
              </span>
              {llAh !== null && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    llAh >= 0 ? 'text-[#059669]' : 'text-[#DC2626]'
                  }`}
                >
                  {formatPercent(llAh, 1, true)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {(warningOrCriticalAlerts.length > 0 ||
        infoAlerts.length > 0 ||
        statements.lineItems.length > 0) && (
        <div className="border-t border-slate-100 px-5 py-3 bg-[#F8FAFC]/60 rounded-b-xl flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
              {warningOrCriticalAlerts.length > 0 ? (
                warningOrCriticalAlerts.map((alert, idx) => (
                  <div
                    key={`${alert.field}-${idx}`}
                    className={`flex items-center gap-1.5 ${
                      alert.severity === 'critical'
                        ? 'text-[#DC2626]'
                        : 'text-[#D97706]'
                    }`}
                  >
                    {alert.severity === 'critical' ? (
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      <strong className="font-medium">{alert.field}:</strong>{' '}
                      {alert.message}
                    </span>
                  </div>
                ))
              ) : (
                infoAlerts.slice(0, 1).map((alert, idx) => (
                  <div
                    key={`${alert.field}-${idx}`}
                    className="flex items-center gap-1.5 text-slate-600"
                  >
                    <Info className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span>
                      <strong className="font-medium text-slate-700">
                        {alert.field}:
                      </strong>{' '}
                      {alert.message}
                    </span>
                  </div>
                ))
              )}
            </div>

            {statements.lineItems.length > 0 && (
              <button
                type="button"
                onClick={() => setShowStatementsTable((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Table2 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                <span>
                  {showStatementsTable
                    ? 'Ocultar BP & DRE Extraídos'
                    : 'Conferir BP & DRE Extraídos (AH/AV)'}
                </span>
                {showStatementsTable ? (
                  <ChevronUp className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                )}
              </button>
            )}
          </div>

          {warningOrCriticalAlerts.length > 0 && infoAlerts.length > 0 && (
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
              {infoAlerts.map((alert, idx) => (
                <span key={`${alert.field}-${idx}`} className="inline-flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>
                    <strong className="font-medium text-slate-600">{alert.field}:</strong>{' '}
                    {alert.message}
                  </span>
                </span>
              ))}
            </div>
          )}

          {showStatementsTable && (
            <div className="mt-2 overflow-x-auto rounded-lg border border-[#E2E8F0] bg-white">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-slate-50/80 text-slate-600">
                    <th className="py-2.5 pl-4 pr-3 font-medium">
                      Conta Contábil ({unit})
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      {statements.currentPeriodLabel}
                    </th>
                    {statements.hasPreviousPeriod && (
                      <>
                        <th className="px-3 py-2.5 text-right font-medium">
                          {statements.previousPeriodLabel || 'Anterior'}
                        </th>
                        <th className="px-3 py-2.5 text-right font-medium">
                          AH (%)
                        </th>
                      </>
                    )}
                    <th className="px-3 py-2.5 text-right font-medium">
                      AV {statements.currentPeriodLabel} (%)
                    </th>
                    {statements.hasPreviousPeriod && (
                      <th className="py-2.5 pl-3 pr-4 text-right font-medium">
                        AV {statements.previousPeriodLabel || 'Ant.'} (%)
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {groups.map((groupName) => {
                    const rows = statements.lineItems.filter(
                      (item) => item.group === groupName
                    );
                    if (rows.length === 0) return null;
                    return (
                      <FragmentGroup
                        key={groupName}
                        groupName={groupName}
                        rows={rows}
                        unit={unit}
                        hasPreviousPeriod={statements.hasPreviousPeriod}
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function FragmentGroup({
  groupName,
  rows,
  unit,
  hasPreviousPeriod,
}: {
  groupName: string;
  rows: ExtractedStatements['lineItems'];
  unit: string;
  hasPreviousPeriod: boolean;
}) {
  const colSpan = hasPreviousPeriod ? 6 : 3;
  return (
    <>
      <tr className="bg-slate-50/50">
        <td
          colSpan={colSpan}
          className="py-2 px-4 text-xs font-semibold text-slate-700"
        >
          {groupName === 'DRE'
            ? 'Demonstração do Resultado do Exercício (DRE)'
            : `Balanço Patrimonial — ${groupName}`}
        </td>
      </tr>
      {rows.map((row) => {
        const isBold = [
          'ativo_total',
          'ativo_circulante',
          'passivo_circulante',
          'patrimonio_liquido',
          'receita_liquida',
          'lucro_bruto',
          'ebit',
          'lucro_liquido',
        ].includes(row.key);
        return (
          <tr
            key={row.key}
            className="hover:bg-slate-50/70 transition-colors"
          >
            <td
              className={`py-2 pl-4 pr-3 text-slate-800 ${
                isBold ? 'font-semibold text-[#0F172A]' : ''
              }`}
            >
              {row.label}
            </td>
            <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-900">
              {formatCurrency(row.currentValue, unit)}
            </td>
            {hasPreviousPeriod && (
              <>
                <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-600">
                  {formatCurrency(row.previousValue, unit)}
                </td>
                <td
                  className={`px-3 py-2 text-right font-mono tabular-nums ${
                    row.horizontalChangePct === null
                      ? 'text-slate-400'
                      : row.horizontalChangePct >= 0
                      ? 'text-[#059669]'
                      : 'text-[#DC2626]'
                  }`}
                >
                  {formatPercent(row.horizontalChangePct, 1, true)}
                </td>
              </>
            )}
            <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-600">
              {formatPercent(row.verticalShareCurrentPct, 1)}
            </td>
            {hasPreviousPeriod && (
              <td className="py-2 pl-3 pr-4 text-right font-mono tabular-nums text-slate-500">
                {formatPercent(row.verticalSharePreviousPct, 1)}
              </td>
            )}
          </tr>
        );
      })}
    </>
  );
}
