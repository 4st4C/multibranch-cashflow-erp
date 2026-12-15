import {
  ArrowDownRight,
  ArrowUpRight,
  Landmark,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { ErpPayload } from "../domain/types";

const fmtBRL = (val: number | string) =>
  Number(val).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function ControladoriaPage({ data }: { data: ErpPayload }) {
  const { branches, kpis, dre, alerts } = data;

  const dreRows = [
    { label: "(+) Receita Bruta Liquidada", value: dre.grossRevenue, bold: true },
    { label: "(-) Impostos sobre Faturamento (~11,33%)", value: -dre.taxes, negative: true },
    { label: "(=) Receita Operacional Líquida", value: dre.netRevenue, bold: true, highlight: true },
    { label: "(-) Custos Diretos (CMV / CSP)", value: -dre.directCosts, negative: true },
    { label: "(=) Margem de Contribuição", value: dre.contributionMargin, bold: true },
    { label: "(-) Despesas Operacionais (OPEX)", value: -dre.opex, negative: true },
    { label: "(=) EBITDA Operacional", value: dre.ebitda, bold: true, highlight: true },
    { label: "(-) Despesas & Tarifas Financeiras", value: -dre.financialResult, negative: true },
    { label: "(=) Lucro Líquido do Exercício", value: dre.netProfit, bold: true, final: true },
  ];

  return (
    <div className="space-y-6">
      {/* Saldos por Filial */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {branches.map((br) => (
          <div key={br.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                {br.code}
              </span>
              <span className="text-xs text-slate-500">
                {br.city}/{br.state}
              </span>
            </div>
            <p className="font-semibold text-slate-900 mt-2">{br.name}</p>
            <p className="text-xl font-bold text-teal-700 mt-1">{fmtBRL(br.cash_balance)}</p>
          </div>
        ))}
      </div>

      {/* KPIs Executivos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Caixa Consolidado</span>
            <Landmark className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{fmtBRL(kpis.totalCash)}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Contas a Receber (OPEN)</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2">{fmtBRL(kpis.openReceivables)}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Contas a Pagar (OPEN)</span>
            <ArrowDownRight className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-bold text-rose-700 mt-2">{fmtBRL(kpis.openPayables)}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Margem EBITDA</span>
            <TrendingUp className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-indigo-700 mt-2">{kpis.ebitdaMarginPct}%</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* DRE Gerencial */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            DRE Gerencial (Regime de Caixa Realizado)
          </h2>
          <div className="divide-y divide-slate-100 text-sm">
            {dreRows.map((row) => (
              <div
                key={row.label}
                className={`py-2.5 px-3 flex items-center justify-between ${
                  row.final
                    ? "bg-slate-900 text-white rounded-lg font-bold mt-2"
                    : row.highlight
                    ? "bg-slate-50 font-bold text-slate-900"
                    : row.bold
                    ? "font-semibold text-slate-800"
                    : "text-slate-600"
                }`}
              >
                <span>{row.label}</span>
                <span
                  className={
                    row.final
                      ? "text-teal-300"
                      : row.negative
                      ? "text-rose-600"
                      : "text-slate-900"
                  }
                >
                  {fmtBRL(row.value)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Alertas de Controladoria */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-500" />
            Alertas de Controladoria ({alerts.length})
          </h2>
          {alerts.length === 0 ? (
            <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg">
              Nenhum estouro orçamentário ou restrição de liquidez detectada no escopo atual.
            </p>
          ) : (
            alerts.map((al, i) => (
              <div
                key={i}
                className={`p-3 rounded-lg border text-xs space-y-1 ${
                  al.severity === "CRITICAL"
                    ? "bg-rose-50 border-rose-200 text-rose-900"
                    : "bg-amber-50 border-amber-200 text-amber-900"
                }`}
              >
                <div className="font-bold">{al.title}</div>
                <p className="opacity-90">{al.detail}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
