<?php

namespace App\Http\Controllers;

use App\Models\Branch;
use App\Models\CostCenter;
use App\Models\LedgerEntry;
use Illuminate\Http\Request;

class ErpDashboardController extends Controller
{
    public function summary(Request $request)
    {
        $branchId = $request->query('branch_id');

        $branches = Branch::with('costCenters')->get();
        $selectedBranches = $branchId ? $branches->where('id', (int)$branchId) : $branches;

        $entriesQuery = LedgerEntry::with(['branch', 'costCenter'])->orderByDesc('due_date');
        if ($branchId) {
            $entriesQuery->where('branch_id', (int)$branchId);
        }
        $entries = $entriesQuery->get();

        $settled = $entries->where('status', 'SETTLED');
        $grossRevenue = (float) $settled->where('dre_group', 'REVENUE')->sum('amount');

        $avgTaxRate = $selectedBranches->count() > 0
            ? (float) $selectedBranches->avg('tax_rate')
            : 0.1133;

        $taxes = round($grossRevenue * $avgTaxRate, 2);
        $netRevenue = round($grossRevenue - $taxes, 2);
        $directCosts = (float) $settled->where('dre_group', 'DIRECT_COST')->sum('amount');
        $contributionMargin = round($netRevenue - $directCosts, 2);
        $opex = (float) $settled->where('dre_group', 'OPEX')->sum('amount');
        $ebitda = round($contributionMargin - $opex, 2);
        $financialResult = (float) $settled->where('dre_group', 'FINANCIAL')->sum('amount');
        $netProfit = round($ebitda - $financialResult, 2);

        $totalCash = (float) $selectedBranches->sum('cash_balance');
        $openReceivables = (float) $entries->where('status', 'OPEN')->where('dre_group', 'REVENUE')->sum('amount');
        $openPayables = (float) $entries->where('status', 'OPEN')->whereIn('dre_group', ['DIRECT_COST', 'OPEX', 'FINANCIAL'])->sum('amount');

        $alerts = [];
        $ccQuery = CostCenter::with('branch');
        if ($branchId) {
            $ccQuery->where('branch_id', (int)$branchId);
        }
        $costCenters = $ccQuery->get()->map(function ($cc) use ($entries, &$alerts) {
            $spent = (float) $entries
                ->where('cost_center_id', $cc->id)
                ->whereIn('dre_group', ['DIRECT_COST', 'OPEX'])
                ->sum('amount');
            $budget = (float) $cc->monthly_budget;
            $pct = $budget > 0 ? round(($spent / $budget) * 100, 1) : 0;

            if ($pct >= 100) {
                $alerts[] = [
                    'severity' => 'CRITICAL',
                    'branch' => $cc->branch->name,
                    'title' => "Orçamento estourado: {$cc->name}",
                    'detail' => "Executado {$pct}% do teto mensal (R$ " . number_format($spent, 2, ',', '.') . " / R$ " . number_format($budget, 2, ',', '.') . ")."
                ];
            } elseif ($pct >= 85) {
                $alerts[] = [
                    'severity' => 'WARNING',
                    'branch' => $cc->branch->name,
                    'title' => "Atenção orçamentária: {$cc->name}",
                    'detail' => "Consumo em {$pct}% do orçamento previsto para o mês."
                ];
            }

            return [
                'id' => $cc->id,
                'code' => $cc->code,
                'name' => $cc->name,
                'branch_name' => $cc->branch->name,
                'branch_id' => $cc->branch_id,
                'monthly_budget' => $budget,
                'spent' => $spent,
                'usage_pct' => $pct,
            ];
        });

        foreach ($selectedBranches as $br) {
            $branchOutflow = (float) $entries
                ->where('branch_id', $br->id)
                ->whereIn('dre_group', ['DIRECT_COST', 'OPEX'])
                ->sum('amount');
            $dailyBurn = max(1, $branchOutflow / 30);
            $runwayDays = round(((float)$br->cash_balance) / $dailyBurn);
            if ($runwayDays < 20) {
                $alerts[] = [
                    'severity' => 'WARNING',
                    'branch' => $br->name,
                    'title' => "Liquidez restrita na {$br->name}",
                    'detail' => "Caixa atual cobre aproximadamente {$runwayDays} dias de operação no ritmo corrente."
                ];
            }
        }

        return response()->json([
            'branches' => $branches,
            'kpis' => [
                'totalCash' => $totalCash,
                'openReceivables' => $openReceivables,
                'openPayables' => $openPayables,
                'netProfit' => $netProfit,
                'ebitdaMarginPct' => $netRevenue > 0 ? round(($ebitda / $netRevenue) * 100, 1) : 0,
            ],
            'dre' => [
                'grossRevenue' => $grossRevenue,
                'taxes' => $taxes,
                'netRevenue' => $netRevenue,
                'directCosts' => $directCosts,
                'contributionMargin' => $contributionMargin,
                'opex' => $opex,
                'ebitda' => $ebitda,
                'financialResult' => $financialResult,
                'netProfit' => $netProfit,
            ],
            'costCenters' => $costCenters->values(),
            'alerts' => $alerts,
            'entries' => $entries->values(),
        ]);
    }

    public function storeEntry(Request $request)
    {
        $data = $request->validate([
            'branch_id' => 'required|exists:branches,id',
            'cost_center_id' => 'required|exists:cost_centers,id',
            'due_date' => 'required|date',
            'description' => 'required|string|max:255',
            'counterparty' => 'required|string|max:255',
            'dre_group' => 'required|in:REVENUE,DIRECT_COST,OPEX,FINANCIAL',
            'status' => 'required|in:OPEN,SETTLED',
            'amount' => 'required|numeric|min:0.01',
        ]);

        $entry = LedgerEntry::create($data);

        if ($entry->status === 'SETTLED') {
            $branch = Branch::find($entry->branch_id);
            if ($entry->dre_group === 'REVENUE') {
                $branch->increment('cash_balance', $entry->amount);
            } else {
                $branch->decrement('cash_balance', $entry->amount);
            }
        }

        return response()->json($entry, 201);
    }

    public function settleEntry(LedgerEntry $entry)
    {
        if ($entry->status === 'OPEN') {
            $entry->update(['status' => 'SETTLED']);
            $branch = Branch::find($entry->branch_id);
            if ($entry->dre_group === 'REVENUE') {
                $branch->increment('cash_balance', $entry->amount);
            } else {
                $branch->decrement('cash_balance', $entry->amount);
            }
        }

        return response()->json($entry);
    }
}
