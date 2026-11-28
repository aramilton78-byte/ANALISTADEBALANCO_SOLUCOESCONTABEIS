import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  FileSpreadsheet,
  FileText,
  Loader2,
  Upload,
} from 'lucide-react';

interface UploadWorkspaceProps {
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
  isLoading: boolean;
  loadingStage: string;
  errorMessage: string | null;
}

export function UploadWorkspace({
  onFileSelected,
  onLoadSample,
  isLoading,
  loadingStage,
  errorMessage,
}: UploadWorkspaceProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0 || isLoading) return;
    onFileSelected(files[0]);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoading) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  return (
    <section className="mx-auto max-w-5xl px-6 py-12 lg:py-16">
      <div className="max-w-3xl">
        <p className="text-xs font-medium tracking-wide text-slate-500">
          Metodologia Assaf Neto · CPC 00 / CPC 26 · Análise Fundamentalista
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#0F172A] sm:text-4xl [text-wrap:balance]">
          Diagnóstico executivo de Balanço Patrimonial, DRE e Balancetes
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600 max-w-2xl">
          Envie demonstrações financeiras para extração contábil auditada,
          cálculo de indicadores de liquidez, estrutura de capital e
          rentabilidade, além de simulação interativa de sensibilidade.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mt-8 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50/70 p-4 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-medium">Não foi possível concluir a análise</p>
            <p className="mt-1 text-red-700">{errorMessage}</p>
          </div>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => !isLoading && inputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !isLoading) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          role="button"
          tabIndex={isLoading ? -1 : 0}
          aria-label="Área para envio de demonstrações financeiras"
          className={`lg:col-span-8 flex flex-col justify-between rounded-xl border bg-white p-8 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
            isDragging
              ? 'border-slate-900 bg-slate-50'
              : 'border-[#E2E8F0] hover:border-slate-400'
          } ${isLoading ? 'pointer-events-none opacity-80' : ''}`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.xlsx,.xls,.csv,.docx"
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
          />

          {isLoading ? (
            <div className="my-auto py-8 flex flex-col items-start gap-4">
              <div className="flex items-center gap-3 text-slate-900">
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span className="text-base font-semibold">
                  Processando demonstração financeira
                </span>
              </div>
              <p className="text-sm text-slate-600">{loadingStage}</p>
              <div className="w-full space-y-2.5 pt-2">
                <div className="h-2.5 w-3/4 rounded bg-slate-100 animate-pulse" />
                <div className="h-2.5 w-1/2 rounded bg-slate-100 animate-pulse" />
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-slate-700">
                  <Upload className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="text-xs font-medium text-slate-500">
                  .pdf · .xlsx · .xls · .csv · .docx
                </span>
              </div>

              <div className="mt-6">
                <h2 className="text-lg font-semibold text-[#0F172A]">
                  Arraste e solte o arquivo contábil ou clique para selecionar
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  Aceita relatórios anuais em PDF, balancetes e planilhas
                  financeiras em Excel/CSV ou notas explicativas em Word.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5 text-xs text-slate-500">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    PDF multimodal nativo
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <FileSpreadsheet className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    SheetJS &amp; Mammoth no navegador
                  </span>
                </div>
                <span className="font-medium text-slate-900">
                  Selecionar arquivo →
                </span>
              </div>
            </>
          )}
        </div>

        <div className="lg:col-span-4 flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-7">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-slate-700">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2 className="mt-5 text-base font-semibold text-[#0F172A]">
              Demonstração para sala de aula
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Teste imediatamente com o caso completo da{' '}
              <span className="font-medium text-slate-800">
                Metalúrgica Atlântico Sul S.A.
              </span>{' '}
              (exercícios 2024 vs. 2025, em R$ mil).
            </p>
            <dl className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <dt>Ativo Total (2025)</dt>
                <dd className="font-mono tabular-nums font-medium text-slate-900">
                  R$ 176.000 mil
                </dd>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <dt>Receita Líquida</dt>
                <dd className="font-mono tabular-nums font-medium text-slate-900">
                  R$ 218.500 mil
                </dd>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <dt>Lucro Líquido</dt>
                <dd className="font-mono tabular-nums font-medium text-slate-900">
                  R$ 16.500 mil
                </dd>
              </div>
            </dl>
          </div>

          <button
            type="button"
            onClick={onLoadSample}
            disabled={isLoading}
            className="mt-6 w-full rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            Carregar Balanço de Exemplo
          </button>
        </div>
      </div>
    </section>
  );
}
