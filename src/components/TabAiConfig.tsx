import { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Zap,
} from 'lucide-react';
import { OpenRouterConfig } from '../types/financial';

interface TabAiConfigProps {
  config: OpenRouterConfig;
  onChange: (next: OpenRouterConfig) => void;
  onResetDefaults: () => void;
}

const PRESET_MODELS: Array<{ id: string; label: string; note: string }> = [
  {
    id: 'openai/gpt-4o-mini',
    label: 'OpenAI GPT-4o Mini',
    note: 'Rápido e consistente em JSON',
  },
  {
    id: 'google/gemini-2.5-flash',
    label: 'Google Gemini 2.5 Flash (via OpenRouter)',
    note: 'Leitura multimodal e PDF nativa',
  },
  {
    id: 'anthropic/claude-3.5-sonnet',
    label: 'Anthropic Claude 3.5 Sonnet',
    note: 'Alta precisão analítica e PDF',
  },
  {
    id: 'deepseek/deepseek-chat-v3-0324',
    label: 'DeepSeek V3',
    note: 'Excelente custo-benefício em texto',
  },
  {
    id: 'meta-llama/llama-3.3-70b-instruct',
    label: 'Meta Llama 3.3 70B',
    note: 'Modelo aberto de alta capacidade',
  },
];

export function TabAiConfig({
  config,
  onChange,
  onResetDefaults,
}: TabAiConfigProps) {
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const updateField = <K extends keyof OpenRouterConfig>(
    key: K,
    value: OpenRouterConfig[K]
  ) => {
    setTestResult(null);
    onChange({ ...config, [key]: value });
  };

  const handleTestConnection = async () => {
    setTestResult(null);
    if (!config.apiKey.trim()) {
      setTestResult({
        ok: false,
        message: 'Informe uma chave de acesso OpenRouter antes de testar.',
      });
      return;
    }

    setIsTesting(true);
    try {
      const res = await fetch('/api/openrouter/test', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(config),
      });
      const text = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(`Resposta inesperada (HTTP ${res.status}).`);
      }

      if (!res.ok) {
        throw new Error(
          typeof data?.error === 'string'
            ? data.error
            : `Falha ao testar conexão (HTTP ${res.status}).`
        );
      }

      setTestResult({
        ok: true,
        message: `Conexão validada com ${String(data.model)} em ${String(
          data.elapsedMs
        )} ms.`,
      });
    } catch (err: unknown) {
      setTestResult({
        ok: false,
        message:
          err instanceof Error ? err.message : 'Erro ao validar conexão.',
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <section className="lg:col-span-8 rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8 space-y-6">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-[#0F172A]">
                Camada de IA Configurável &amp; Fallback (OpenRouter)
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Configure uma chave e modelo secundário compatível com o padrão
                OpenRouter para assumir automaticamente o julgamento contábil em
                caso de falha na camada primária.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setTestResult(null);
                onResetDefaults();
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restaurar Padrões</span>
            </button>
          </header>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <div>
              <p className="text-sm font-semibold text-[#0F172A]">
                Ativar camada secundária OpenRouter
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Quando habilitado, erros de execução ou indisponibilidade do
                motor primário acionam o modelo configurado sem interromper a
                análise.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={config.enabled}
              onClick={() => updateField('enabled', !config.enabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-md border transition-colors ${
                config.enabled
                  ? 'border-[#059669] bg-[#059669]'
                  : 'border-slate-300 bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded bg-white transition-transform ${
                  config.enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-[#0F172A]">
              Modo de Operação da Camada
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => updateField('mode', 'fallback')}
                className={`flex flex-col items-start rounded-lg border p-4 text-left transition-colors cursor-pointer ${
                  config.mode === 'fallback'
                    ? 'border-[#0F172A] bg-slate-50'
                    : 'border-[#E2E8F0] bg-white hover:border-slate-300'
                }`}
              >
                <span className="text-sm font-semibold text-[#0F172A]">
                  Automático (Fallback em Falha)
                </span>
                <span className="mt-1 text-xs leading-relaxed text-slate-600">
                  Usa o Gemini primário e recorre ao OpenRouter apenas se houver
                  erro ou indisponibilidade.
                </span>
              </button>

              <button
                type="button"
                onClick={() => updateField('mode', 'direct')}
                className={`flex flex-col items-start rounded-lg border p-4 text-left transition-colors cursor-pointer ${
                  config.mode === 'direct'
                    ? 'border-[#0F172A] bg-slate-50'
                    : 'border-[#E2E8F0] bg-white hover:border-slate-300'
                }`}
              >
                <span className="text-sm font-semibold text-[#0F172A]">
                  Execução Direta via OpenRouter
                </span>
                <span className="mt-1 text-xs leading-relaxed text-slate-600">
                  Envia os documentos diretamente para o modelo OpenRouter
                  configurado abaixo.
                </span>
              </button>
            </div>
          </div>

          <div className="space-y-4 border-t border-slate-100 pt-5">
            <div>
              <label
                htmlFor="openrouter-key"
                className="flex items-center gap-1.5 text-sm font-medium text-[#0F172A]"
              >
                <KeyRound className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <span>Chave de Acesso OpenRouter (API Key)</span>
              </label>
              <div className="mt-2 flex items-center gap-2">
                <input
                  id="openrouter-key"
                  type={showKey ? 'text' : 'password'}
                  autoComplete="off"
                  placeholder="sk-or-v1-..."
                  value={config.apiKey}
                  onChange={(e) => updateField('apiKey', e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 font-mono text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F172A] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? 'Ocultar chave' : 'Mostrar chave'}
                  className="rounded-lg border border-[#E2E8F0] bg-white p-2.5 text-slate-600 hover:bg-slate-50 cursor-pointer shrink-0"
                >
                  {showKey ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                {config.apiKey && (
                  <button
                    type="button"
                    onClick={() => updateField('apiKey', '')}
                    className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Limpar
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                Armazenada apenas localmente no navegador e encaminhada em tempo
                de execução ao endpoint proxy do servidor.
              </p>
            </div>

            <div>
              <label
                htmlFor="openrouter-model"
                className="block text-sm font-medium text-[#0F172A]"
              >
                Modelo de IA (Slug OpenRouter)
              </label>
              <input
                id="openrouter-model"
                type="text"
                placeholder="ex: openai/gpt-4o-mini"
                value={config.model}
                onChange={(e) => updateField('model', e.target.value)}
                className="mt-2 w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 font-mono text-sm text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
              />

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {PRESET_MODELS.map((preset) => {
                  const selected = config.model.trim() === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => updateField('model', preset.id)}
                      className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#0F172A] bg-slate-50'
                          : 'border-[#E2E8F0] bg-white hover:border-slate-300'
                      }`}
                    >
                      <span className="text-xs font-semibold text-[#0F172A]">
                        {preset.label}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {preset.id} · {preset.note}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-4 border-t border-slate-100 pt-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
              <Sliders className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <span>Parâmetros Padrão OpenRouter (Chat Completions)</span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="openrouter-baseurl"
                  className="block text-xs font-medium text-slate-600"
                >
                  Endpoint Base URL
                </label>
                <input
                  id="openrouter-baseurl"
                  type="url"
                  value={config.baseUrl}
                  onChange={(e) => updateField('baseUrl', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 font-mono text-xs text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="openrouter-temp"
                    className="font-medium text-slate-600"
                  >
                    Temperatura
                  </label>
                  <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                    {config.temperature.toFixed(2)}
                  </span>
                </div>
                <input
                  id="openrouter-temp"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={config.temperature}
                  onChange={(e) =>
                    updateField('temperature', Number(e.target.value))
                  }
                  className="mt-2 w-full cursor-pointer"
                />
              </div>

              <div>
                <label
                  htmlFor="openrouter-tokens"
                  className="block text-xs font-medium text-slate-600"
                >
                  Máximo de Tokens (max_tokens)
                </label>
                <input
                  id="openrouter-tokens"
                  type="number"
                  min={1024}
                  max={16384}
                  step={512}
                  value={config.maxTokens}
                  onChange={(e) =>
                    updateField(
                      'maxTokens',
                      Math.max(1024, Number(e.target.value) || 8192)
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 font-mono text-xs text-[#0F172A] tabular-nums focus:border-[#0F172A] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="openrouter-referer"
                  className="block text-xs font-medium text-slate-600"
                >
                  HTTP-Referer (Identificação)
                </label>
                <input
                  id="openrouter-referer"
                  type="text"
                  value={config.siteUrl}
                  onChange={(e) => updateField('siteUrl', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 font-mono text-xs text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="openrouter-title"
                  className="block text-xs font-medium text-slate-600"
                >
                  X-Title (Aplicação)
                </label>
                <input
                  id="openrouter-title"
                  type="text"
                  value={config.appTitle}
                  onChange={(e) => updateField('appTitle', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 font-mono text-xs text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isTesting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isTesting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Zap className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {isTesting ? 'Testando conexão...' : 'Testar Conexão OpenRouter'}
              </span>
            </button>

            {testResult && (
              <div
                role="status"
                className={`flex items-center gap-2 text-xs font-medium ${
                  testResult.ok ? 'text-[#059669]' : 'text-[#DC2626]'
                }`}
              >
                {testResult.ok && (
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}
          </div>
        </section>

        <aside className="lg:col-span-4 rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <ShieldCheck
              className="h-4 w-4 text-[#059669]"
              aria-hidden="true"
            />
            <h3 className="text-base font-semibold text-[#0F172A]">
              Arquitetura de Resiliência
            </h3>
          </div>

          <ol className="space-y-4 text-sm text-slate-600">
            <li className="space-y-1">
              <p className="font-semibold text-[#0F172A]">
                1. Motor Primário (Gemini)
              </p>
              <p className="text-xs leading-relaxed">
                Executa primeiro com extração estruturada e schema contábil
                rígido no servidor.
              </p>
            </li>
            <li className="space-y-1 border-t border-slate-100 pt-3">
              <p className="font-semibold text-[#0F172A]">
                2. Transição Silenciosa (Fallback)
              </p>
              <p className="text-xs leading-relaxed">
                Se houver falha de execução, erro de cota ou oscilação de rede,
                o servidor aciona o OpenRouter automaticamente na mesma
                requisição.
              </p>
            </li>
            <li className="space-y-1 border-t border-slate-100 pt-3">
              <p className="font-semibold text-[#0F172A]">
                3. Reconciliação Determinística
              </p>
              <p className="text-xs leading-relaxed">
                Independentemente do modelo usado, todos os 13 indicadores
                fundamentalistas passam pela camada de validação matemática em
                TypeScript.
              </p>
            </li>
          </ol>

          <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs text-slate-600">
            <p className="font-semibold text-[#0F172A]">Status Atual</p>
            <p className="mt-1">
              {config.enabled && config.apiKey.trim()
                ? config.mode === 'direct'
                  ? `Execução direta ativa (${config.model})`
                  : `Fallback armado (${config.model})`
                : config.enabled
                ? 'Habilitado, aguardando chave OpenRouter'
                : 'Desativado (apenas motor primário)'}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
