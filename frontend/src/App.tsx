import React, { useEffect, useState, useCallback } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  Landmark,
  Layers,
  Plus,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { getDemoErpDashboard, createDemoErpEntry, settleDemoErpEntry } from "./demoApi";

interface Branch {
  id: number;
  code: string;
  name: string;
  city: string;
  state: string;
  cash_balance: string;
  tax_rate: string;
}

interface CostCenterSummary {
  id: number;
  code: string;
  name: string;
  branch_name: string;
  branch_id: number;
  monthly_budget: number;
  spent: number;
  usage_pct: number;
}

interface AlertItem {
  severity: "CRITICAL" | "WARNING";
  branch: string;
  title: string;
  detail: string;
}

interface LedgerEntry {
  id: number;
  branch_id: number;
  cost_center_id: number;
  due_date: string;
  description: string;
  counterparty: string;
  dre_group: "REVENUE" | "DIRECT_COST" | "OPEX" | "FINANCIAL";
  status: "OPEN" | "SETTLED";
  amount: string;
  branch: Branch;
  cost_center: { id: number; code: string; name: string };
}

interface ErpPayload {
  branches: Branch[];
  kpis: {
    totalCash: number;
    openReceivables: number;
    openPayables: number;
    netProfit: number;
    ebitdaMarginPct: number;
  };
  dre: {
    grossRevenue: number;
    taxes: number;
    netRevenue: number;
    directCosts: number;
    contributionMargin: number;
    opex: number;
    ebitda: number;
    financialResult: number;
    netProfit: number;
  };
  costCenters: CostCenterSummary[];
  alerts: AlertItem[];
  entries: LedgerEntry[];
}

const fmtBRL = (val: number | string) =>
  Number(val).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const dreGroupLabel: Record<LedgerEntry["dre_group"], string> = {
  REVENUE: "Receita Operacional",
  DIRECT_COST: "Custo Direto (CMV/CSP)",
  OPEX: "Despesa Operacional (OPEX)",
  FINANCIAL: "Resultado Financeiro",
};

export default function App() {
  const [branchFilter, setBranchFilter] = useState<string>("ALL");
  const [data, setData] = useState<ErpPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(false);

  const [formBranchId, setFormBranchId] = useState<string>("");
  const [formCcId, setFormCcId] = useState<string>("");
  const [formDesc, setFormDesc] = useState("");
  const [formCounterparty, setFormCounterparty] = useState("");
  const [formGroup, setFormGroup] = useState<LedgerEntry["dre_group"]>("REVENUE");
  const [formStatus, setFormStatus] = useState<LedgerEntry["status"]>("SETTLED");
  const [formAmount, setFormAmount] = useState("");
  const [formDueDate] = useState("2026-12-15");

  const loadDashboard = useCallback(async () => {
    let json: ErpPayload;
    try {
      const qs = branchFilter === "ALL" ? "" : `?branch_id=${branchFilter}`;
      const res = await fetch(`/api/dashboard${qs}`);
      if (!res.ok) throw new Error("API offline");
      json = await res.json();
      setDemoMode(false);
    } catch {
      json = getDemoErpDashboard(branchFilter);
      setDemoMode(true);
    }
    setData(json);
    setLoading(false);

    if (json.branches.length > 0 && !formBranchId) {
      setFormBranchId(String(json.branches[0].id));
    }
    if (json.costCenters.length > 0 && !formCcId) {
      setFormCcId(String(json.costCenters[0].id));
    }
  }, [branchFilter, formBranchId, formCcId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleCreateEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!formBranchId || !formCcId || !formDesc || !formCounterparty || !formAmount) return;

    const payload = {
      branch_id: Number(formBranchId),
      cost_center_id: Number(formCcId),
      due_date: formDueDate,
      description: formDesc,
      counterparty: formCounterparty,
      dre_group: formGroup,
      status: formStatus,
      amount: Number(formAmount),
    };
    if (demoMode) {
      createDemoErpEntry(payload);
    } else {
      await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }

    setFormDesc("");
    setFormCounterparty("");
    setFormAmount("");
    await loadDashboard();
  }

  async function handleSettle(entryId: number) {
    if (demoMode) {
      settleDemoErpEntry(entryId);
    } else {
      await fetch(`/api/entries/${entryId}/settle`, { method: "PATCH" });
    }
    await loadDashboard();
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-[#E9EEF4] flex items-center justify-center text-slate-700 text-sm font-medium">
        Carregando controladoria multi-filiais...
      </div>
    );
  }

  const availableCostCenters = data.costCenters.filter(
    (cc) => !formBranchId || String(cc.branch_id) === formBranchId
  );

  return (
    <div className="min-h-screen bg-[#E9EEF4] text-slate-800">
      <header className="bg-[#162B3A] text-white border-b border-[#243F52] shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-teal-600/25 border border-teal-400/30 text-teal-200">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-white">
                MultiBranch Cashflow ERP {demoMode && <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-mono uppercase">Demo Sandbox</span>}
              </h1>
              <p className="text-xs text-slate-300">
                Controladoria Multi-Filiais, DRE Gerencial em Tempo Real & Alertas Orçamentários
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-lg bg-[#0F1F2B] p-1 border border-[#29465B]">
            <button
              onClick={() => setBranchFilter("ALL")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                branchFilter === "ALL"
                  ? "bg-teal-600 text-white shadow-sm"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              Consolidado Grupo
            </button>
            {data.branches.map((br) => (
              <button
                key={br.id}
                onClick={() => setBranchFilter(String(br.id))}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                  branchFilter === String(br.id)
                    ? "bg-teal-600 text-white shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
              >
                {br.name}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {data.alerts.length > 0 && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.alerts.map((al, i) => (
              <div
                key={i}
                className={`rounded-xl p-4 border shadow-sm flex items-start gap-3 text-xs ${
                  al.severity === "CRITICAL"
                    ? "bg-rose-50 border-rose-300 text-rose-900"
                    : "bg-amber-50 border-amber-300 text-amber-900"
                }`}
              >
                <ShieldAlert
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    al.severity === "CRITICAL" ? "text-rose-700" : "text-amber-700"
                  }`}
                />
                <div>
                  <div className="font-semibold">
                    [{al.branch}] {al.title}
                  </div>
                  <p className="mt-0.5 opacity-90">{al.detail}</p>
                </div>
              </div>
            ))}
          </section>
        )}

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-[#FAFBFD] border border-slate-300/80 border-t-4 border-t-teal-600 p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-600 text-xs font-medium">
              <span>Disponibilidade em Caixa</span>
              <span className="p-1.5 rounded-lg bg-teal-100/80 text-teal-800">
                <Landmark className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums">
              {fmtBRL(data.kpis.totalCash)}
            </p>
            <span className="mt-1 inline-block text-xs text-slate-500">
              Saldo bancário imediato
            </span>
          </div>

          <div className="rounded-xl bg-[#FAFBFD] border border-slate-300/80 border-t-4 border-t-emerald-600 p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-600 text-xs font-medium">
              <span>Lucro Líquido (DRE)</span>
              <span className="p-1.5 rounded-lg bg-emerald-100/80 text-emerald-800">
                <TrendingUp className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums">
              {fmtBRL(data.kpis.netProfit)}
            </p>
            <span className="mt-1 inline-block text-xs text-emerald-700 font-medium">
              Margem EBITDA: {data.kpis.ebitdaMarginPct}%
            </span>
          </div>

          <div className="rounded-xl bg-[#FAFBFD] border border-slate-300/80 border-t-4 border-t-sky-600 p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-600 text-xs font-medium">
              <span>Contas a Receber (Aberto)</span>
              <span className="p-1.5 rounded-lg bg-sky-100/80 text-sky-800">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums">
              {fmtBRL(data.kpis.openReceivables)}
            </p>
            <span className="mt-1 inline-block text-xs text-slate-500">
              Medições e faturas pendentes
            </span>
          </div>

          <div className="rounded-xl bg-[#FAFBFD] border border-slate-300/80 border-t-4 border-t-rose-600 p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-600 text-xs font-medium">
              <span>Contas a Pagar (Aberto)</span>
              <span className="p-1.5 rounded-lg bg-rose-100/80 text-rose-800">
                <ArrowDownRight className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums">
              {fmtBRL(data.kpis.openPayables)}
            </p>
            <span className="mt-1 inline-block text-xs text-rose-700 font-medium">
              Compromissos provisionados
            </span>
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-xl bg-[#FAFBFD] border border-slate-300/80 p-6 shadow-sm">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-200">
              <div className="p-2 rounded-lg bg-teal-50 border border-teal-200 text-teal-800">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  DRE Gerencial (Regime de Caixa Liquidado)
                </h2>
                <p className="text-xs text-slate-500">
                  Demonstração do Resultado consolidada por grupo contábil
                </p>
              </div>
            </div>

            <div className="mt-4 divide-y divide-slate-200/70 text-xs tabular-nums">
              <div className="py-2.5 flex justify-between font-semibold text-slate-900">
                <span>(+) Receita Operacional Bruta</span>
                <span className="text-emerald-700">{fmtBRL(data.dre.grossRevenue)}</span>
              </div>
              <div className="py-2.5 flex justify-between text-slate-600">
                <span>(-) Deduções & Impostos sobre Faturamento</span>
                <span className="text-rose-700">- {fmtBRL(data.dre.taxes)}</span>
              </div>
              <div className="py-2.5 px-2.5 rounded bg-[#F1F5F9] flex justify-between font-bold text-slate-900">
                <span>(=) Receita Operacional Líquida</span>
                <span>{fmtBRL(data.dre.netRevenue)}</span>
              </div>
              <div className="py-2.5 flex justify-between text-slate-600">
                <span>(-) Custos Diretos de Projetos / CMV</span>
                <span className="text-rose-700">- {fmtBRL(data.dre.directCosts)}</span>
              </div>
              <div className="py-2.5 px-2.5 rounded bg-[#F1F5F9] flex justify-between font-bold text-slate-900">
                <span>(=) Margem de Contribuição</span>
                <span>{fmtBRL(data.dre.contributionMargin)}</span>
              </div>
              <div className="py-2.5 flex justify-between text-slate-600">
                <span>(-) Despesas Operacionais (OPEX)</span>
                <span className="text-rose-700">- {fmtBRL(data.dre.opex)}</span>
              </div>
              <div className="py-2.5 px-2.5 rounded bg-teal-50/80 border border-teal-200/70 flex justify-between font-bold text-teal-950">
                <span>(=) EBITDA Operacional</span>
                <span>{fmtBRL(data.dre.ebitda)}</span>
              </div>
              <div className="py-2.5 flex justify-between text-slate-600">
                <span>(-) Despesas Financeiras & Tarifas</span>
                <span className="text-rose-700">- {fmtBRL(data.dre.financialResult)}</span>
              </div>
              <div className="py-3 px-3 rounded-lg bg-[#162B3A] text-white flex justify-between font-bold text-sm mt-2">
                <span>(=) Lucro Líquido do Exercício</span>
                <span className="text-teal-300">{fmtBRL(data.dre.netProfit)}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl bg-[#FAFBFD] border border-slate-300/80 p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 pb-4 border-b border-slate-200">
                <div className="p-2 rounded-lg bg-slate-200/80 text-slate-800">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Orçamento por Centro de Custo
                  </h2>
                  <p className="text-xs text-slate-500">
                    Controle de teto departamental (Custos Diretos + OPEX)
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-4">
                {data.costCenters.map((cc) => (
                  <div key={cc.id} className="p-3.5 rounded-lg bg-white border border-slate-200">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="font-mono font-semibold text-teal-800">{cc.code}</span>{" "}
                        <strong className="text-slate-900">{cc.name}</strong>
                        <span className="block text-[11px] text-slate-500">{cc.branch_name}</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          cc.usage_pct >= 100
                            ? "bg-rose-100 text-rose-800"
                            : cc.usage_pct >= 85
                            ? "bg-amber-100 text-amber-900"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {cc.usage_pct}%
                      </span>
                    </div>
                    <div className="mt-2.5 w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          cc.usage_pct >= 100
                            ? "bg-rose-600"
                            : cc.usage_pct >= 85
                            ? "bg-amber-500"
                            : "bg-teal-600"
                        }`}
                        style={{ width: `${Math.min(100, cc.usage_pct)}%` }}
                      />
                    </div>
                    <div className="mt-2 flex justify-between text-[11px] text-slate-500 tabular-nums">
                      <span>Realizado: <strong className="text-slate-800">{fmtBRL(cc.spent)}</strong></span>
                      <span>Teto mensal: {fmtBRL(cc.monthly_budget)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-xl bg-[#FAFBFD] border border-slate-300/80 p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">
            Registrar Novo Título / Movimentação Contábil
          </h2>
          <form onSubmit={handleCreateEntry} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 text-xs">
            <select
              value={formBranchId}
              onChange={(e) => {
                setFormBranchId(e.target.value);
                const firstCc = data.costCenters.find((c) => String(c.branch_id) === e.target.value);
                if (firstCc) setFormCcId(String(firstCc.id));
              }}
              className="rounded-lg bg-white border border-slate-300 px-3 py-2 text-slate-800"
            >
              {data.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            <select
              value={formCcId}
              onChange={(e) => setFormCcId(e.target.value)}
              className="rounded-lg bg-white border border-slate-300 px-3 py-2 text-slate-800"
            >
              {availableCostCenters.map((cc) => (
                <option key={cc.id} value={cc.id}>
                  {cc.code} - {cc.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              placeholder="Descrição do lançamento"
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              className="rounded-lg bg-white border border-slate-300 px-3 py-2 text-slate-800"
              required
            />

            <input
              type="text"
              placeholder="Cliente / Fornecedor"
              value={formCounterparty}
              onChange={(e) => setFormCounterparty(e.target.value)}
              className="rounded-lg bg-white border border-slate-300 px-3 py-2 text-slate-800"
              required
            />

            <select
              value={formGroup}
              onChange={(e) => setFormGroup(e.target.value as LedgerEntry["dre_group"])}
              className="rounded-lg bg-white border border-slate-300 px-3 py-2 text-slate-800"
            >
              <option value="REVENUE">Receita (+)</option>
              <option value="DIRECT_COST">Custo Direto (-)</option>
              <option value="OPEX">Despesa OPEX (-)</option>
              <option value="FINANCIAL">Financeiro (-)</option>
            </select>

            <div className="flex gap-1.5">
              <input
                type="number"
                step="0.01"
                placeholder="Valor R$"
                value={formAmount}
                onChange={(e) => setFormAmount(e.target.value)}
                className="w-full rounded-lg bg-white border border-slate-300 px-2.5 py-2 text-slate-800"
                required
              />
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as LedgerEntry["status"])}
                className="rounded-lg bg-white border border-slate-300 px-2 py-2 text-slate-800"
              >
                <option value="SETTLED">Pago</option>
                <option value="OPEN">Aberto</option>
              </select>
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold px-4 py-2 transition shadow-sm"
            >
              <Plus className="w-4 h-4" /> Lançar
            </button>
          </form>
        </section>

        <section className="rounded-xl bg-[#FAFBFD] border border-slate-300/80 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 bg-[#F4F7FA]">
            <h2 className="text-sm font-semibold text-slate-900">Razão Contábil & Contas a Pagar/Receber</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 bg-[#F1F5F9] font-semibold">
                  <th className="py-3 px-4 whitespace-nowrap">Vencimento</th>
                  <th className="py-3 px-4 whitespace-nowrap">Filial / CC</th>
                  <th className="py-3 px-4">Histórico & Contraparte</th>
                  <th className="py-3 px-4 whitespace-nowrap">Grupo DRE</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Valor</th>
                  <th className="py-3 px-4 text-center whitespace-nowrap">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {data.entries.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-100/80 transition">
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap tabular-nums">
                      {new Date(item.due_date).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-semibold text-slate-900">{item.branch.name}</span>
                      <span className="block text-[11px] text-slate-500">{item.cost_center.name}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-medium text-slate-900 block">{item.description}</span>
                      <span className="text-[11px] text-slate-500">{item.counterparty}</span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 font-medium">
                        {dreGroupLabel[item.dre_group]}
                      </span>
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-bold whitespace-nowrap tabular-nums ${
                        item.dre_group === "REVENUE" ? "text-emerald-700" : "text-rose-700"
                      }`}
                    >
                      {item.dre_group === "REVENUE" ? "+" : "-"} {fmtBRL(item.amount)}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {item.status === "SETTLED" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100/80 text-emerald-800 border border-emerald-300/70 font-medium">
                          <CheckCircle2 className="w-3 h-3" /> Liquidado
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSettle(item.id)}
                          className="px-2.5 py-1 rounded-md bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200 font-medium transition"
                        >
                          Baixar Título
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
