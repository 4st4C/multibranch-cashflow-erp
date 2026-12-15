import React, { useState } from "react";
import { CheckCircle2, Plus } from "lucide-react";
import { DreGroup, EntryStatus, ErpPayload } from "../domain/types";
import { CreateEntryInput } from "../repositories/ErpRepository";

const fmtBRL = (val: number | string) =>
  Number(val).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const dreGroupLabel: Record<DreGroup, string> = {
  REVENUE: "Receita Operacional",
  DIRECT_COST: "Custo Direto (CMV/CSP)",
  OPEX: "Despesa Operacional (OPEX)",
  FINANCIAL: "Despesa Financeira",
};

interface EntriesPageProps {
  data: ErpPayload;
  onCreateEntry: (input: CreateEntryInput) => Promise<void>;
  onSettleEntry: (id: number) => Promise<void>;
}

export function EntriesPage({ data, onCreateEntry, onSettleEntry }: EntriesPageProps) {
  const [branchId, setBranchId] = useState<string>(String(data.branches[0]?.id ?? ""));
  const filteredCCs = data.costCenters.filter((c) => String(c.branch_id) === branchId);
  const [costCenterId, setCostCenterId] = useState<string>(String(filteredCCs[0]?.id ?? ""));
  const [dueDate, setDueDate] = useState("2026-12-15");
  const [description, setDescription] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [dreGroup, setDreGroup] = useState<DreGroup>("REVENUE");
  const [status, setStatus] = useState<EntryStatus>("SETTLED");
  const [amount, setAmount] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function handleBranchChange(newBranchId: string) {
    setBranchId(newBranchId);
    const firstCc = data.costCenters.find((c) => String(c.branch_id) === newBranchId);
    setCostCenterId(firstCc ? String(firstCc.id) : "");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const activeCcId = costCenterId || String(filteredCCs[0]?.id ?? "");
    if (!branchId || !activeCcId || !description || !counterparty || Number(amount) <= 0) return;

    try {
      await onCreateEntry({
        branch_id: Number(branchId),
        cost_center_id: Number(activeCcId),
        due_date: dueDate,
        description,
        counterparty,
        dre_group: dreGroup,
        status,
        amount: Number(amount),
      });
      setDescription("");
      setCounterparty("");
      setAmount("");
    } catch (err: any) {
      setErrorMsg(err.message || "Falha ao registrar lançamento.");
    }
  }

  async function handleSettleClick(id: number) {
    setErrorMsg(null);
    try {
      await onSettleEntry(id);
    } catch (err: any) {
      setErrorMsg(err.message || "Falha ao liquidar título.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Plus className="w-4 h-4 text-teal-600" />
          Novo Lançamento Contábil / Financeiro
        </h2>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={branchId}
            onChange={(e) => handleBranchChange(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {data.branches.map((b) => (
              <option key={b.id} value={String(b.id)}>
                {b.code} — {b.name}
              </option>
            ))}
          </select>

          <select
            value={costCenterId || String(filteredCCs[0]?.id ?? "")}
            onChange={(e) => setCostCenterId(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {filteredCCs.map((cc) => (
              <option key={cc.id} value={String(cc.id)}>
                {cc.code} — {cc.name}
              </option>
            ))}
          </select>

          <select
            value={dreGroup}
            onChange={(e) => setDreGroup(e.target.value as DreGroup)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {Object.entries(dreGroupLabel).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as EntryStatus)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="SETTLED">Liquidado (Impacta Caixa)</option>
            <option value="OPEN">Em Aberto (Provisão)</option>
          </select>

          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descrição do lançamento"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />

          <input
            type="text"
            value={counterparty}
            onChange={(e) => setCounterparty(e.target.value)}
            placeholder="Cliente / Fornecedor"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />

          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />

          <div className="flex gap-2">
            <input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Valor (R$)"
              className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700"
            >
              Lançar
            </button>
          </div>
        </form>

        {errorMsg && (
          <div className="mt-3 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Tabela de Lançamentos */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
        <h2 className="text-base font-bold text-slate-900 mb-4">
          Razão Analítico ({data.entries.length} lançamentos)
        </h2>
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
              <th className="py-2 pr-3">Vencimento</th>
              <th className="py-2 px-3">Filial / CC</th>
              <th className="py-2 px-3">Descrição</th>
              <th className="py-2 px-3">Grupo DRE</th>
              <th className="py-2 px-3 text-right">Valor</th>
              <th className="py-2 pl-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.entries.map((entry) => (
              <tr key={entry.id} className="hover:bg-slate-50">
                <td className="py-2.5 pr-3 text-xs text-slate-600 whitespace-nowrap">
                  {entry.due_date}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100">
                    {entry.branch.code}
                  </span>
                  <span className="text-xs text-slate-500 ml-1.5">{entry.cost_center.code}</span>
                </td>
                <td className="py-2.5 px-3">
                  <p className="font-medium text-slate-900">{entry.description}</p>
                  <p className="text-xs text-slate-500">{entry.counterparty}</p>
                </td>
                <td className="py-2.5 px-3 text-xs font-semibold text-slate-600">
                  {dreGroupLabel[entry.dre_group]}
                </td>
                <td
                  className={`py-2.5 px-3 text-right font-bold whitespace-nowrap ${
                    entry.dre_group === "REVENUE" ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {entry.dre_group === "REVENUE" ? "+" : "-"}
                  {fmtBRL(entry.amount)}
                </td>
                <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                  {entry.status === "SETTLED" ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Liquidado
                    </span>
                  ) : (
                    <button
                      onClick={() => handleSettleClick(entry.id)}
                      className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400"
                    >
                      Liquidar Título
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
