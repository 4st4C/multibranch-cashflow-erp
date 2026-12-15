import { History, Layers } from "lucide-react";
import { ErpPayload } from "../domain/types";

const fmtBRL = (val: number | string) =>
  Number(val).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function GovernancePage({ data }: { data: ErpPayload }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Orçamento por Centro de Custo */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Layers className="w-4 h-4 text-teal-600" />
          Execução Orçamentária por Centro de Custo
        </h2>

        <div className="space-y-4">
          {data.costCenters.map((cc) => (
            <div key={cc.id} className="border border-slate-200 rounded-lg p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900">
                  {cc.code} — {cc.name}
                </span>
                <span
                  className={`font-bold px-2 py-0.5 rounded ${
                    cc.usage_pct >= 100
                      ? "bg-rose-100 text-rose-800"
                      : cc.usage_pct >= 85
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {cc.usage_pct}%
                </span>
              </div>
              <p className="text-xs text-slate-500">{cc.branch_name}</p>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full ${
                    cc.usage_pct >= 100
                      ? "bg-rose-600"
                      : cc.usage_pct >= 85
                      ? "bg-amber-500"
                      : "bg-teal-600"
                  }`}
                  style={{ width: `${Math.min(100, cc.usage_pct)}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span>Realizado: {fmtBRL(cc.spent)}</span>
                <span>Teto Mensal: {fmtBRL(cc.monthly_budget)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Trilha de Auditoria */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <History className="w-4 h-4 text-indigo-600" />
          Trilha de Auditoria de Controladoria
        </h2>

        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
          {data.auditLogs.map((log) => (
            <div key={log.id} className="border border-slate-200 rounded-lg p-3 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                  {log.action}
                </span>
                <span className="text-slate-400">
                  {new Date(log.created_at).toLocaleString("pt-BR")}
                </span>
              </div>
              <p className="text-slate-800 font-medium pt-1">{log.summary}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
