import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react';
import { IndicatorStatus, RiskLevel } from '../types/financial';

interface StatusBadgeProps {
  status: IndicatorStatus | RiskLevel | 'Atenção' | 'Crítico';
}

export function StatusBadge({ status }: StatusBadgeProps) {
  if (status === 'Saudável' || status === 'Baixo') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-[#059669] whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (status === 'Atenção' || status === 'Moderado') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-[#D97706] whitespace-nowrap shrink-0">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (status === 'Elevado') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-orange-200 bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700 whitespace-nowrap shrink-0">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (status === 'Crítico') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-[#DC2626] whitespace-nowrap shrink-0">
        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
      <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
