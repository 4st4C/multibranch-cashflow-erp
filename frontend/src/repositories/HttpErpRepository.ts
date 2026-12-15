import { ErpPayload } from "../domain/types";
import { CreateEntryInput, CreateTransferInput, ErpRepository } from "./ErpRepository";

async function parseError(res: Response, fallback: string): Promise<string> {
  try {
    const json = await res.json();
    if (json?.message) return json.message;
    if (json?.errors) {
      const first = Object.values(json.errors)[0];
      if (Array.isArray(first) && first[0]) return String(first[0]);
    }
  } catch {
    // ignore
  }
  return fallback;
}

export class HttpErpRepository implements ErpRepository {
  readonly mode = "API" as const;

  async getDashboard(branchFilter: string): Promise<ErpPayload> {
    const qs = branchFilter === "ALL" ? "" : `?branch_id=${branchFilter}`;
    const res = await fetch(`/api/dashboard${qs}`);
    if (!res.ok) throw new Error("Laravel API offline");
    return res.json();
  }

  async createEntry(input: CreateEntryInput): Promise<void> {
    const res = await fetch("/api/entries", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error(await parseError(res, "Erro ao criar lançamento"));
  }

  async settleEntry(entryId: number): Promise<void> {
    const res = await fetch(`/api/entries/${entryId}/settle`, {
      method: "PATCH",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(await parseError(res, "Erro ao liquidar título"));
  }

  async createTransfer(input: CreateTransferInput): Promise<void> {
    const res = await fetch("/api/transfers", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error(await parseError(res, "Erro ao transferir entre filiais"));
  }

  async closePeriod(periodYm: string, closedBy = "Controller", notes?: string): Promise<void> {
    const res = await fetch("/api/periods/close", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ period_ym: periodYm, closed_by: closedBy, notes }),
    });
    if (!res.ok) throw new Error(await parseError(res, "Erro ao encerrar competência"));
  }
}
