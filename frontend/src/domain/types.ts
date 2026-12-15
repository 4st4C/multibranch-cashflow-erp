export type DreGroup = "REVENUE" | "DIRECT_COST" | "OPEX" | "FINANCIAL";
export type EntryStatus = "OPEN" | "SETTLED";

export interface Branch {
  id: number;
  code: string;
  name: string;
  city: string;
  state: string;
  cash_balance: string;
  tax_rate: string;
}

export interface CostCenterSummary {
  id: number;
  code: string;
  name: string;
  branch_name: string;
  branch_id: number;
  monthly_budget: number;
  spent: number;
  usage_pct: number;
}

export interface AlertItem {
  severity: "CRITICAL" | "WARNING";
  branch: string;
  title: string;
  detail: string;
}

export interface LedgerEntry {
  id: number;
  branch_id: number;
  cost_center_id: number;
  due_date: string;
  description: string;
  counterparty: string;
  dre_group: DreGroup;
  status: EntryStatus;
  amount: string;
  branch: Branch;
  cost_center: { id: number; code: string; name: string };
}

export interface BranchTransfer {
  id: number;
  from_branch_id: number;
  to_branch_id: number;
  transfer_date: string;
  description: string;
  amount: string;
  from_branch: Branch;
  to_branch: Branch;
}

export interface PeriodClosure {
  id: number;
  period_ym: string;
  closed_by: string;
  notes?: string | null;
  created_at?: string;
}

export interface ErpAuditLog {
  id: number;
  action: string;
  entity_type: string;
  entity_id: string;
  summary: string;
  created_at: string;
}

export interface ErpPayload {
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
  transfers: BranchTransfer[];
  closures: PeriodClosure[];
  auditLogs: ErpAuditLog[];
}
