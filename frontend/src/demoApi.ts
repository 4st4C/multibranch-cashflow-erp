export interface DemoBranch {
  id: number;
  code: string;
  name: string;
  city: string;
  state: string;
  cash_balance: string;
  tax_rate: string;
}

const BRANCHES: DemoBranch[] = [
  { id: 1, code: "MGF-01", name: "Filial Maringá (HQ)", city: "Maringá", state: "PR", cash_balance: "184500.00", tax_rate: "0.1133" },
  { id: 2, code: "CWB-02", name: "Filial Curitiba", city: "Curitiba", state: "PR", cash_balance: "126800.00", tax_rate: "0.1133" },
  { id: 3, code: "LDB-03", name: "Filial Londrina", city: "Londrina", state: "PR", cash_balance: "92400.00", tax_rate: "0.1133" },
];

const COST_CENTERS = [
  { id: 1, code: "CC-101", name: "Engenharia & Projetos", branch_id: 1, monthly_budget: 28000 },
  { id: 2, code: "CC-102", name: "Infraestrutura Cloud & TI", branch_id: 1, monthly_budget: 14000 },
  { id: 3, code: "CC-201", name: "Operações Sul", branch_id: 2, monthly_budget: 32000 },
  { id: 4, code: "CC-301", name: "Comercial & Logística", branch_id: 3, monthly_budget: 22000 },
];

let entries = [
  { id: 1, branch_id: 1, cost_center_id: 1, due_date: "2026-12-05", description: "Faturamento Projeto Usina Solar 750 kWp", counterparty: "Agroindustrial Norte PR", dre_group: "REVENUE" as const, status: "SETTLED" as const, amount: "148000.00" },
  { id: 2, branch_id: 1, cost_center_id: 1, due_date: "2026-12-08", description: "Equipamentos Inversores & Baterias LFP", counterparty: "Distribuidora Fotovoltaica Brasil", dre_group: "DIRECT_COST" as const, status: "SETTLED" as const, amount: "64200.00" },
  { id: 3, branch_id: 1, cost_center_id: 1, due_date: "2026-12-10", description: "Equipe Técnica de Campo & Comissionamento", counterparty: "Folha Operacional MGF", dre_group: "OPEX" as const, status: "SETTLED" as const, amount: "29400.00" },
  { id: 4, branch_id: 1, cost_center_id: 2, due_date: "2026-12-12", description: "Cluster AWS, Bancos Gerenciados & Licenças", counterparty: "Amazon Web Services", dre_group: "OPEX" as const, status: "SETTLED" as const, amount: "12300.00" },
  { id: 5, branch_id: 2, cost_center_id: 3, due_date: "2026-12-11", description: "Contrato Manutenção Subestação Industrial", counterparty: "Metalúrgica Curitiba S/A", dre_group: "REVENUE" as const, status: "SETTLED" as const, amount: "96500.00" },
  { id: 6, branch_id: 2, cost_center_id: 3, due_date: "2026-12-14", description: "Insumos Elétricos & Proteção Média Tensão", counterparty: "EletroSul Suprimentos", dre_group: "DIRECT_COST" as const, status: "SETTLED" as const, amount: "38900.00" },
  { id: 7, branch_id: 2, cost_center_id: 3, due_date: "2026-12-18", description: "Frota Técnica & Locação Equipamentos", counterparty: "Locadora Araucária", dre_group: "OPEX" as const, status: "OPEN" as const, amount: "27800.00" },
  { id: 8, branch_id: 3, cost_center_id: 4, due_date: "2026-12-16", description: "Consultoria Eficiência Energética Grupo A", counterparty: "Cooperativa Café Londrina", dre_group: "REVENUE" as const, status: "OPEN" as const, amount: "72000.00" },
  { id: 9, branch_id: 3, cost_center_id: 4, due_date: "2026-12-19", description: "Despesas Viagens & Prospecção Regional", counterparty: "Reembolsos Corporativos", dre_group: "OPEX" as const, status: "SETTLED" as const, amount: "16400.00" },
  { id: 10, branch_id: 1, cost_center_id: 2, due_date: "2026-12-20", description: "Rendimento Aplicação Liquidez Diária", counterparty: "Banco Itaú Empresas", dre_group: "FINANCIAL" as const, status: "SETTLED" as const, amount: "3850.00" },
];

export function getDemoErpDashboard(branchIdFilter: string) {
  const bId = branchIdFilter === "ALL" ? null : Number(branchIdFilter);
  const filteredBranches = bId ? BRANCHES.filter((b) => b.id === bId) : BRANCHES;
  const filteredEntries = bId ? entries.filter((e) => e.branch_id === bId) : entries;
  const filteredCCs = bId ? COST_CENTERS.filter((c) => c.branch_id === bId) : COST_CENTERS;

  const sumBy = (grp: string, status?: string) =>
    filteredEntries
      .filter((e) => e.dre_group === grp && (!status || e.status === status))
      .reduce((acc, e) => acc + Number(e.amount), 0);

  const grossRevenue = sumBy("REVENUE");
  const taxes = Number((grossRevenue * 0.1133).toFixed(2));
  const netRevenue = grossRevenue - taxes;
  const directCosts = sumBy("DIRECT_COST");
  const contributionMargin = netRevenue - directCosts;
  const opex = sumBy("OPEX");
  const ebitda = contributionMargin - opex;
  const financialResult = sumBy("FINANCIAL");
  const netProfit = ebitda + financialResult;

  const totalCash = filteredBranches.reduce((acc, b) => acc + Number(b.cash_balance), 0);
  const openReceivables = sumBy("REVENUE", "OPEN");
  const openPayables = sumBy("DIRECT_COST", "OPEN") + sumBy("OPEX", "OPEN");

  const costCenters = filteredCCs.map((cc) => {
    const br = BRANCHES.find((b) => b.id === cc.branch_id)!;
    const spent = entries
      .filter((e) => e.cost_center_id === cc.id && (e.dre_group === "OPEX" || e.dre_group === "DIRECT_COST"))
      .reduce((acc, e) => acc + Number(e.amount), 0);
    const usage_pct = Number(((spent / cc.monthly_budget) * 100).toFixed(1));
    return {
      ...cc,
      branch_name: br.name,
      spent,
      usage_pct,
    };
  });

  const alerts = costCenters
    .filter((cc) => cc.usage_pct >= 85)
    .map((cc) => ({
      severity: (cc.usage_pct >= 100 ? "CRITICAL" : "WARNING") as "CRITICAL" | "WARNING",
      branch: cc.branch_name,
      title: cc.usage_pct >= 100 ? `Orçamento Estourado (${cc.code})` : `Alerta Preventivo 85% (${cc.code})`,
      detail: `Centro de custo "${cc.name}" atingiu ${cc.usage_pct}% do teto mensal.`,
    }));

  const hydratedEntries = filteredEntries
    .map((e) => ({
      ...e,
      branch: BRANCHES.find((b) => b.id === e.branch_id)!,
      cost_center: COST_CENTERS.find((c) => c.id === e.cost_center_id)!,
    }))
    .sort((a, b) => b.id - a.id);

  return {
    branches: BRANCHES,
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
    entries: hydratedEntries,
  };
}

export function createDemoErpEntry(payload: {
  branch_id: number;
  cost_center_id: number;
  due_date: string;
  description: string;
  counterparty: string;
  dre_group: "REVENUE" | "DIRECT_COST" | "OPEX" | "FINANCIAL";
  status: "OPEN" | "SETTLED";
  amount: number;
}) {
  const nextId = entries.reduce((m, e) => Math.max(m, e.id), 0) + 1;
  entries = [
    ...entries,
    {
      ...payload,
      id: nextId,
      amount: Number(payload.amount).toFixed(2),
    },
  ];
}

export function settleDemoErpEntry(entryId: number) {
  entries = entries.map((e) => (e.id === entryId ? { ...e, status: "SETTLED" as const } : e));
}
