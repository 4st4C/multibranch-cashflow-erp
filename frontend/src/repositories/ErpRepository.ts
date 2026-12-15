import { DreGroup, EntryStatus, ErpPayload } from "../domain/types";

export interface CreateEntryInput {
  branch_id: number;
  cost_center_id: number;
  due_date: string;
  description: string;
  counterparty: string;
  dre_group: DreGroup;
  status: EntryStatus;
  amount: number;
}

export interface CreateTransferInput {
  from_branch_id: number;
  to_branch_id: number;
  transfer_date: string;
  description: string;
  amount: number;
}

export interface ErpRepository {
  readonly mode: "API" | "SANDBOX";
  getDashboard(branchFilter: string): Promise<ErpPayload>;
  createEntry(input: CreateEntryInput): Promise<void>;
  settleEntry(entryId: number): Promise<void>;
  createTransfer(input: CreateTransferInput): Promise<void>;
  closePeriod(periodYm: string, closedBy?: string, notes?: string): Promise<void>;
  resetSandbox?(): void;
}
