import { AlertItem, Branch, CostCenterSummary, LedgerEntry } from "./types";

export interface RawCostCenter {
  id: number;
  code: string;
  name: string;
  branch_id: number;
  monthly_budget: number;
}

export function computeErpMetrics(
  allBranches: Branch[],
  allCostCenters: RawCostCenter[],
  allEntries: LedgerEntry[],
  branchIdFilter: string
) {
  const bId = branchIdFilter === "ALL" ? null : Number(branchIdFilter);
  const selectedBranches = bId ? allBranches.filter((b) => b.id === bId) : allBranches;
  const scopedEntries = bId ? allEntries.filter((e) => e.branch_id === bId) : allEntries;
  const scopedCCs = bId ? allCostCenters.filter((c) => c.branch_id === bId) : allCostCenters;

  const settled = scopedEntries.filter((e) => e.status === "SETTLED");
  const grossRevenue = settled
    .filter((e) => e.dre_group === "REVENUE")
    .reduce((acc, e) => acc + Number(e.amount), 0);

  const avgTaxRate =
    selectedBranches.length > 0
      ? selectedBranches.reduce((acc, b) => acc + Number(b.tax_rate), 0) / selectedBranches.length
      : 0.1133;

  const taxes = Number((grossRevenue * avgTaxRate).toFixed(2));
  const netRevenue = Number((grossRevenue - taxes).toFixed(2));
  const directCosts = settled
    .filter((e) => e.dre_group === "DIRECT_COST")
    .reduce((acc, e) => acc + Number(e.amount), 0);
  const contributionMargin = Number((netRevenue - directCosts).toFixed(2));
  const opex = settled
    .filter((e) => e.dre_group === "OPEX")
    .reduce((acc, e) => acc + Number(e.amount), 0);
  const ebitda = Number((contributionMargin - opex).toFixed(2));
  const financialResult = settled
    .filter((e) => e.dre_group === "FINANCIAL")
    .reduce((acc, e) => acc + Number(e.amount), 0);
  const netProfit = Number((ebitda - financialResult).toFixed(2));

  const totalCash = selectedBranches.reduce((acc, b) => acc + Number(b.cash_balance), 0);
  const openReceivables = scopedEntries
    .filter((e) => e.status === "OPEN" && e.dre_group === "REVENUE")
    .reduce((acc, e) => acc + Number(e.amount), 0);
  const openPayables = scopedEntries
    .filter((e) => e.status === "OPEN" && e.dre_group !== "REVENUE")
    .reduce((acc, e) => acc + Number(e.amount), 0);

  const alerts: AlertItem[] = [];

  const costCenters: CostCenterSummary[] = scopedCCs.map((cc) => {
    const br = allBranches.find((b) => b.id === cc.branch_id)!;
    const spent = allEntries
      .filter((e) => e.cost_center_id === cc.id && (e.dre_group === "DIRECT_COST" || e.dre_group === "OPEX"))
      .reduce((acc, e) => acc + Number(e.amount), 0);
    const usage_pct = cc.monthly_budget > 0 ? Number(((spent / cc.monthly_budget) * 100).toFixed(1)) : 0;

    if (usage_pct >= 100) {
      alerts.push({
        severity: "CRITICAL",
        branch: br.name,
        title: `Orçamento estourado: ${cc.name}`,
        detail: `Executado ${usage_pct}% do teto mensal previsto para ${cc.code}.`,
      });
    } else if (usage_pct >= 85) {
      alerts.push({
        severity: "WARNING",
        branch: br.name,
        title: `Atenção orçamentária: ${cc.name}`,
        detail: `Consumo atingiu ${usage_pct}% do orçamento mensal de ${cc.code}.`,
      });
    }

    return {
      ...cc,
      branch_name: br.name,
      spent,
      usage_pct,
    };
  });

  for (const br of selectedBranches) {
    const outflow = allEntries
      .filter((e) => e.branch_id === br.id && (e.dre_group === "DIRECT_COST" || e.dre_group === "OPEX"))
      .reduce((acc, e) => acc + Number(e.amount), 0);
    const dailyBurn = Math.max(1, outflow / 30);
    const runwayDays = Math.round(Number(br.cash_balance) / dailyBurn);
    if (runwayDays < 20) {
      alerts.push({
        severity: "WARNING",
        branch: br.name,
        title: `Liquidez restrita na ${br.name}`,
        detail: `Caixa atual cobre aproximadamente ${runwayDays} dias de operação no ritmo corrente.`,
      });
    }
  }

  return {
    kpis: {
      totalCash,
      openReceivables,
      openPayables,
      netProfit,
      ebitdaMarginPct: netRevenue > 0 ? Number(((ebitda / netRevenue) * 100).toFixed(1)) : 0,
    },
    dre: {
      grossRevenue,
      taxes,
      netRevenue,
      directCosts,
      contributionMargin,
      opex,
      ebitda,
      financialResult,
      netProfit,
    },
    costCenters,
    alerts,
    scopedEntries,
  };
}
