import { computeErpMetrics, RawCostCenter } from "../domain/dreCalculator";
import {
  Branch,
  BranchTransfer,
  ErpAuditLog,
  ErpPayload,
  LedgerEntry,
  PeriodClosure,
} from "../domain/types";
import { CreateEntryInput, CreateTransferInput, ErpRepository } from "./ErpRepository";

const STORAGE_KEY = "multibranch_erp_sandbox_v2";

interface ErpSandboxState {
  branches: Branch[];
  costCenters: RawCostCenter[];
  entries: Omit<LedgerEntry, "branch" | "cost_center">[];
  transfers: Omit<BranchTransfer, "from_branch" | "to_branch">[];
  closures: PeriodClosure[];
  auditLogs: ErpAuditLog[];
}

function buildInitialState(): ErpSandboxState {
  const branches: Branch[] = [
    { id: 1, code: "PR-MGA", name: "Matriz Maringá", city: "Maringá", state: "PR", cash_balance: "148500.00", tax_rate: "0.1133" },
    { id: 2, code: "PR-CAC", name: "Filial Cascavel", city: "Cascavel", state: "PR", cash_balance: "42300.00", tax_rate: "0.1133" },
    { id: 3, code: "PR-LDA", name: "Filial Londrina", city: "Londrina", state: "PR", cash_balance: "86900.00", tax_rate: "0.1133" },
  ];

  const costCenters: RawCostCenter[] = [
    { id: 1, branch_id: 1, code: "CC-101", name: "Engenharia & Homologação", monthly_budget: 45000 },
    { id: 2, branch_id: 1, code: "CC-102", name: "Operações & Frota Técnica", monthly_budget: 28000 },
    { id: 3, branch_id: 2, code: "CC-201", name: "Implantação & Campo Oeste", monthly_budget: 32000 },
    { id: 4, branch_id: 3, code: "CC-301", name: "Comercial & Pós-Venda Norte", monthly_budget: 25000 },
  ];

  const entries: Omit<LedgerEntry, "branch" | "cost_center">[] = [
    { id: 1, branch_id: 1, cost_center_id: 1, due_date: "2026-12-02", description: "Faturamento Usina Fotovoltaica 150 kWp", counterparty: "Agroindustrial Cocamar", dre_group: "REVENUE", status: "SETTLED", amount: "184000.00" },
    { id: 2, branch_id: 1, cost_center_id: 1, due_date: "2026-12-04", description: "Aquisição Inversores Híbridos & Baterias LFP", counterparty: "Distribuidora Solar Brasil", dre_group: "DIRECT_COST", status: "SETTLED", amount: "41200.00" },
    { id: 3, branch_id: 1, cost_center_id: 2, due_date: "2026-12-06", description: "Manutenção Frota & Combustível Equipes", counterparty: "Rede Postos Ipiranga", dre_group: "OPEX", status: "SETTLED", amount: "14800.00" },
    { id: 4, branch_id: 1, cost_center_id: 1, due_date: "2026-12-18", description: "Medição 2ª Etapa Projeto Industrial", counterparty: "Metalúrgica Paraná", dre_group: "REVENUE", status: "OPEN", amount: "62500.00" },
    { id: 5, branch_id: 2, cost_center_id: 3, due_date: "2026-12-03", description: "Contrato Sistema Híbrido Aviário", counterparty: "Cooperativa Coopavel", dre_group: "REVENUE", status: "SETTLED", amount: "96000.00" },
    { id: 6, branch_id: 2, cost_center_id: 3, due_date: "2026-12-08", description: "Estruturas Metálicas & Cabos CC 6mm", counterparty: "Inox Oeste Suprimentos", dre_group: "DIRECT_COST", status: "SETTLED", amount: "34500.00" },
    { id: 7, branch_id: 2, cost_center_id: 3, due_date: "2026-12-20", description: "Locação Munck & Guindaste Instalação", counterparty: "Locadora Oeste", dre_group: "OPEX", status: "OPEN", amount: "9800.00" },
    { id: 8, branch_id: 3, cost_center_id: 4, due_date: "2026-12-05", description: "Projeto Comercial & Armazenamento BESS", counterparty: "Hospital Evangélico Norte", dre_group: "REVENUE", status: "SETTLED", amount: "128000.00" },
    { id: 9, branch_id: 3, cost_center_id: 4, due_date: "2026-12-09", description: "Módulos Monocristalinos N-Type 580W", counterparty: "WEG Solar Distribuição", dre_group: "DIRECT_COST", status: "SETTLED", amount: "22100.00" },
    { id: 10, branch_id: 3, cost_center_id: 4, due_date: "2026-12-11", description: "Tarifas Bancárias & Antecipação Recebíveis", counterparty: "Banco do Brasil PJ", dre_group: "FINANCIAL", status: "SETTLED", amount: "3450.00" },
  ];

  const transfers: Omit<BranchTransfer, "from_branch" | "to_branch">[] = [
    { id: 1, from_branch_id: 1, to_branch_id: 2, transfer_date: "2026-12-01", description: "Aporte de Capital de Giro Operação Oeste", amount: "18000.00" },
  ];

  const closures: PeriodClosure[] = [
    { id: 1, period_ym: "2026-10", closed_by: "Controladoria HQ", notes: "Balancete mensal conciliado e fechado" },
  ];

  const auditLogs: ErpAuditLog[] = [
    { id: 2, action: "INTER_BRANCH_TRANSFER", entity_type: "BranchTransfer", entity_id: "1", summary: "Transferência inter-filiais de R$ 18.000,00 (PR-MGA → PR-CAC)", created_at: "2026-12-01T10:00:00.000Z" },
    { id: 1, action: "PERIOD_CLOSED", entity_type: "PeriodClosure", entity_id: "1", summary: "Competência 2026-10 encerrada por Controladoria HQ.", created_at: "2026-11-05T18:00:00.000Z" },
  ];

  return { branches, costCenters, entries, transfers, closures, auditLogs };
}

export class SandboxErpRepository implements ErpRepository {
  readonly mode = "SANDBOX" as const;
  private state: ErpSandboxState;

  constructor() {
    this.state = this.load();
  }

  private load(): ErpSandboxState {
    try {
      if (typeof localStorage !== "undefined") {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
      }
    } catch {
      // ignore
    }
    return buildInitialState();
  }

  private save() {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      }
    } catch {
      // ignore
    }
  }

  resetSandbox() {
    this.state = buildInitialState();
    this.save();
  }

  private assertPeriodOpen(dateIso: string) {
    const ym = dateIso.slice(0, 7);
    if (this.state.closures.some((c) => c.period_ym === ym)) {
      throw new Error(`A competência ${ym} já está encerrada contabilmente e não aceita novos lançamentos ou liquidações.`);
    }
  }

  async getDashboard(branchFilter: string): Promise<ErpPayload> {
    const hydratedEntries: LedgerEntry[] = this.state.entries.map((e) => ({
      ...e,
      branch: this.state.branches.find((b) => b.id === e.branch_id)!,
      cost_center: this.state.costCenters.find((c) => c.id === e.cost_center_id)!,
    }));

    const metrics = computeErpMetrics(
      this.state.branches,
      this.state.costCenters,
      hydratedEntries,
      branchFilter
    );

    const transfers: BranchTransfer[] = this.state.transfers
      .map((t) => ({
        ...t,
        from_branch: this.state.branches.find((b) => b.id === t.from_branch_id)!,
        to_branch: this.state.branches.find((b) => b.id === t.to_branch_id)!,
      }))
      .sort((a, b) => b.id - a.id);

    return {
      branches: this.state.branches,
      kpis: metrics.kpis,
      dre: metrics.dre,
      costCenters: metrics.costCenters,
      alerts: metrics.alerts,
      entries: metrics.scopedEntries.sort((a, b) => b.id - a.id),
      transfers,
      closures: [...this.state.closures].sort((a, b) => b.period_ym.localeCompare(a.period_ym)),
      auditLogs: this.state.auditLogs,
    };
  }

  async createEntry(input: CreateEntryInput): Promise<void> {
    this.assertPeriodOpen(input.due_date);

    const nextId = this.state.entries.reduce((m, e) => Math.max(m, e.id), 0) + 1;
    const branch = this.state.branches.find((b) => b.id === input.branch_id);
    if (!branch) throw new Error("Filial inválida");

    if (input.status === "SETTLED") {
      const delta = input.dre_group === "REVENUE" ? input.amount : -input.amount;
      branch.cash_balance = (Number(branch.cash_balance) + delta).toFixed(2);
    }

    this.state.entries.push({
      ...input,
      id: nextId,
      amount: input.amount.toFixed(2),
    });

    this.state.auditLogs.unshift({
      id: Date.now(),
      action: "ENTRY_CREATED",
      entity_type: "LedgerEntry",
      entity_id: String(nextId),
      summary: `Lançamento "${input.description}" (${input.dre_group} / ${input.status}) de R$ ${input.amount.toFixed(2)}`,
      created_at: new Date().toISOString(),
    });

    this.save();
  }

  async settleEntry(entryId: number): Promise<void> {
    const entry = this.state.entries.find((e) => e.id === entryId);
    if (!entry || entry.status === "SETTLED") return;

    this.assertPeriodOpen(entry.due_date);

    entry.status = "SETTLED";
    const branch = this.state.branches.find((b) => b.id === entry.branch_id);
    if (branch) {
      const amt = Number(entry.amount);
      const delta = entry.dre_group === "REVENUE" ? amt : -amt;
      branch.cash_balance = (Number(branch.cash_balance) + delta).toFixed(2);
    }

    this.state.auditLogs.unshift({
      id: Date.now(),
      action: "ENTRY_SETTLED",
      entity_type: "LedgerEntry",
      entity_id: String(entry.id),
      summary: `Título #${entry.id} ("${entry.description}") liquidado com impacto em caixa.`,
      created_at: new Date().toISOString(),
    });

    this.save();
  }

  async createTransfer(input: CreateTransferInput): Promise<void> {
    this.assertPeriodOpen(input.transfer_date);

    if (input.from_branch_id === input.to_branch_id) {
      throw new Error("Filiais de origem e destino devem ser distintas.");
    }

    const from = this.state.branches.find((b) => b.id === input.from_branch_id);
    const to = this.state.branches.find((b) => b.id === input.to_branch_id);
    if (!from || !to) throw new Error("Filial não encontrada.");

    if (Number(from.cash_balance) < input.amount) {
      throw new Error(`Saldo insuficiente na ${from.name} para transferir R$ ${input.amount.toFixed(2)}`);
    }

    from.cash_balance = (Number(from.cash_balance) - input.amount).toFixed(2);
    to.cash_balance = (Number(to.cash_balance) + input.amount).toFixed(2);

    const nextId = this.state.transfers.reduce((m, t) => Math.max(m, t.id), 0) + 1;
    this.state.transfers.push({
      ...input,
      id: nextId,
      amount: input.amount.toFixed(2),
    });

    this.state.auditLogs.unshift({
      id: Date.now(),
      action: "INTER_BRANCH_TRANSFER",
      entity_type: "BranchTransfer",
      entity_id: String(nextId),
      summary: `Transferência inter-filiais de R$ ${input.amount.toFixed(2)} (${from.code} → ${to.code})`,
      created_at: new Date().toISOString(),
    });

    this.save();
  }

  async closePeriod(periodYm: string, closedBy = "Controller", notes?: string): Promise<void> {
    if (!/^\d{4}-\d{2}$/.test(periodYm)) {
      throw new Error("Formato de competência inválido. Use YYYY-MM.");
    }
    if (this.state.closures.some((c) => c.period_ym === periodYm)) return;

    const nextId = this.state.closures.reduce((m, c) => Math.max(m, c.id), 0) + 1;
    this.state.closures.push({
      id: nextId,
      period_ym: periodYm,
      closed_by: closedBy,
      notes,
      created_at: new Date().toISOString(),
    });

    this.state.auditLogs.unshift({
      id: Date.now(),
      action: "PERIOD_CLOSED",
      entity_type: "PeriodClosure",
      entity_id: String(nextId),
      summary: `Competência ${periodYm} encerrada por ${closedBy}.`,
      created_at: new Date().toISOString(),
    });

    this.save();
  }
}
