import React, { useState } from "react";
import { ArrowLeftRight, Lock } from "lucide-react";
import { ErpPayload } from "../domain/types";
import { CreateTransferInput } from "../repositories/ErpRepository";

const fmtBRL = (val: number | string) =>
  Number(val).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

interface Props {
  data: ErpPayload;
  onCreateTransfer: (input: CreateTransferInput) => Promise<void>;
  onClosePeriod: (periodYm: string, closedBy: string, notes?: string) => Promise<void>;
}

export function TransfersAndClosurePage({ data, onCreateTransfer, onClosePeriod }: Props) {
  const [fromId, setFromId] = useState(String(data.branches[0]?.id ?? ""));
  const [toId, setToId] = useState(String(data.branches[1]?.id ?? data.branches[0]?.id ?? ""));
  const [transferDate, setTransferDate] = useState("2026-12-15");
  const [description, setDescription] = useState("Remessa de Capital de Giro Inter-Filiais");
  const [amount, setAmount] = useState("15000");
  const [transferError, setTransferError] = useState<string | null>(null);

  const [periodYm, setPeriodYm] = useState("2026-11");
  const [closedBy, setClosedBy] = useState("Controladoria HQ");
  const [notes, setNotes] = useState("Competência revisada e bloqueada contra alterações retroativas");
  const [closureError, setClosureError] = useState<string | null>(null);

  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    setTransferError(null);
    try {
      await onCreateTransfer({
        from_branch_id: Number(fromId),
        to_branch_id: Number(toId),
        transfer_date: transferDate,
        description,
        amount: Number(amount),
      });
    } catch (err: any) {
      setTransferError(err.message || "Falha na transferência.");
    }
  }

  async function handleClose(e: React.FormEvent) {
    e.preventDefault();
    setClosureError(null);
    try {
      await onClosePeriod(periodYm, closedBy, notes);
    } catch (err: any) {
      setClosureError(err.message || "Falha ao encerrar competência.");
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Transferência Atômica */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-teal-600" />
            Transferência Atômica Inter-Filiais
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Operação protegida por lock transacional ordenado por ID para prevenir deadlock e saldo negativo.
          </p>
        </div>

        <form onSubmit={handleTransfer} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={fromId}
              onChange={(e) => setFromId(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {data.branches.map((b) => (
                <option key={b.id} value={String(b.id)}>
                  Origem: {b.code} ({fmtBRL(b.cash_balance)})
                </option>
              ))}
            </select>

            <select
              value={toId}
              onChange={(e) => setToId(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {data.branches.map((b) => (
                <option key={b.id} value={String(b.id)}>
                  Destino: {b.code} ({fmtBRL(b.cash_balance)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="date"
              value={transferDate}
              onChange={(e) => setTransferDate(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Valor (R$)"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700"
          >
            Executar Transferência Atômica
          </button>
        </form>

        {transferError && (
          <p className="text-xs font-semibold text-rose-700 bg-rose-50 p-2.5 rounded-lg border border-rose-200">
            {transferError}
          </p>
        )}

        <div className="pt-2 divide-y divide-slate-100 text-xs">
          {data.transfers.map((t) => (
            <div key={t.id} className="py-2.5 flex items-center justify-between">
              <div>
                <p className="font-semibold text-slate-900">
                  {t.from_branch.code} → {t.to_branch.code} • {t.description}
                </p>
                <p className="text-slate-500">{t.transfer_date}</p>
              </div>
              <span className="font-bold text-teal-700">{fmtBRL(t.amount)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Fechamento Contábil de Competência */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Lock className="w-4 h-4 text-indigo-600" />
            Fechamento Contábil de Competência (Period Lock)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Bloqueia novos lançamentos, liquidações ou transferências retroativas em meses já encerrados.
          </p>
        </div>

        <form onSubmit={handleClose} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="month"
              value={periodYm}
              onChange={(e) => setPeriodYm(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={closedBy}
              onChange={(e) => setClosedBy(e.target.value)}
              placeholder="Responsável"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Observação do fechamento"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
          >
            Encerrar Competência {periodYm}
          </button>
        </form>

        {closureError && (
          <p className="text-xs font-semibold text-rose-700 bg-rose-50 p-2.5 rounded-lg border border-rose-200">
            {closureError}
          </p>
        )}

        <div className="pt-2 space-y-2.5">
          {data.closures.map((c) => (
            <div key={c.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <div className="flex items-center justify-between font-bold text-slate-900">
                <span>Competência {c.period_ym}</span>
                <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">ENCERRADA</span>
              </div>
              <p className="text-slate-600 mt-1">
                Por {c.closed_by} {c.notes ? `— ${c.notes}` : ""}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
