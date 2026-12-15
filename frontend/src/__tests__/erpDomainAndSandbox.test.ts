import { describe, expect, it } from "vitest";
import { SandboxErpRepository } from "../repositories/SandboxErpRepository";

describe("MultiBranch Cashflow ERP Domain & Sandbox Rules", () => {
  it("calcula DRE gerencial consistente e atualiza caixa ao liquidar título OPEN", async () => {
    const repo = new SandboxErpRepository();
    repo.resetSandbox();

    const initial = await repo.getDashboard("1");
    expect(initial.kpis.totalCash).toBe(148500);

    // Liquida título #4 (Receita OPEN de R$ 62.500 na Matriz Maringá)
    await repo.settleEntry(4);
    const updated = await repo.getDashboard("1");
    expect(updated.kpis.totalCash).toBe(211000);
  });

  it("executa transferência atômica inter-filiais e bloqueia saldo insuficiente", async () => {
    const repo = new SandboxErpRepository();
    repo.resetSandbox();

    await repo.createTransfer({
      from_branch_id: 1,
      to_branch_id: 2,
      transfer_date: "2026-12-15",
      description: "Aporte Operacional",
      amount: 20000,
    });

    const dash = await repo.getDashboard("ALL");
    const mga = dash.branches.find((b) => b.id === 1)!;
    const cac = dash.branches.find((b) => b.id === 2)!;
    expect(Number(mga.cash_balance)).toBe(128500);
    expect(Number(cac.cash_balance)).toBe(62300);

    await expect(
      repo.createTransfer({
        from_branch_id: 2,
        to_branch_id: 1,
        transfer_date: "2026-12-15",
        description: "Estouro de saldo",
        amount: 999999,
      })
    ).rejects.toThrow(/Saldo insuficiente/);
  });

  it("bloqueia lançamentos retroativos em competência contábil encerrada", async () => {
    const repo = new SandboxErpRepository();
    repo.resetSandbox();

    await repo.closePeriod("2026-11", "Controller");

    await expect(
      repo.createEntry({
        branch_id: 1,
        cost_center_id: 1,
        due_date: "2026-11-22",
        description: "Despesa retroativa",
        counterparty: "Fornecedor Teste",
        dre_group: "OPEX",
        status: "SETTLED",
        amount: 3500,
      })
    ).rejects.toThrow(/encerrada contabilmente/);
  });
});
