<?php

namespace App\Services;

use App\Models\Branch;
use App\Models\BranchTransfer;
use App\Models\CostCenter;
use App\Models\ErpAuditLog;
use App\Models\LedgerEntry;
use App\Models\PeriodClosure;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CashflowService
{
    public function assertPeriodOpen(string $dateIso): void
    {
        $ym = substr($dateIso, 0, 7);
        if (PeriodClosure::where('period_ym', $ym)->exists()) {
            throw ValidationException::withMessages([
                'due_date' => ["A competência {$ym} já está encerrada contabilmente e não aceita novos lançamentos ou liquidações."],
            ]);
        }
    }

    public function createEntry(array $data): LedgerEntry
    {
        $this->assertPeriodOpen($data['due_date']);

        return DB::transaction(function () use ($data) {
            $entry = LedgerEntry::create($data);

            if ($entry->status === 'SETTLED') {
                $branch = Branch::where('id', $entry->branch_id)->lockForUpdate()->firstOrFail();
                if ($entry->dre_group === 'REVENUE') {
                    $branch->increment('cash_balance', $entry->amount);
                } else {
                    $branch->decrement('cash_balance', $entry->amount);
                }
            }

            ErpAuditLog::create([
                'action' => 'ENTRY_CREATED',
                'entity_type' => 'LedgerEntry',
                'entity_id' => (string) $entry->id,
                'summary' => "Lançamento '{$entry->description}' ({$entry->dre_group} / {$entry->status}) no valor de R$ " . number_format((float)$entry->amount, 2, ',', '.'),
            ]);

            return $entry->load(['branch', 'costCenter']);
        });
    }

    public function settleEntry(LedgerEntry $entry): LedgerEntry
    {
        $this->assertPeriodOpen((string) $entry->due_date);

        return DB::transaction(function () use ($entry) {
            $lockedEntry = LedgerEntry::where('id', $entry->id)->lockForUpdate()->firstOrFail();

            if ($lockedEntry->status === 'OPEN') {
                $lockedEntry->update(['status' => 'SETTLED']);
                $branch = Branch::where('id', $lockedEntry->branch_id)->lockForUpdate()->firstOrFail();

                if ($lockedEntry->dre_group === 'REVENUE') {
                    $branch->increment('cash_balance', $lockedEntry->amount);
                } else {
                    $branch->decrement('cash_balance', $lockedEntry->amount);
                }

                ErpAuditLog::create([
                    'action' => 'ENTRY_SETTLED',
                    'entity_type' => 'LedgerEntry',
                    'entity_id' => (string) $lockedEntry->id,
                    'summary' => "Título #{$lockedEntry->id} ('{$lockedEntry->description}') liquidado com impacto em caixa.",
                ]);
            }

            return $lockedEntry->load(['branch', 'costCenter']);
        });
    }

    public function transferBetweenBranches(array $data): BranchTransfer
    {
        $this->assertPeriodOpen($data['transfer_date']);

        return DB::transaction(function () use ($data) {
            // Ordena locks por ID para prevenir deadlocks em transferências simultâneas cruzadas
            $ids = [(int) $data['from_branch_id'], (int) $data['to_branch_id']];
            sort($ids);
            $lockedBranches = Branch::whereIn('id', $ids)->lockForUpdate()->get()->keyBy('id');

            $from = $lockedBranches->get((int) $data['from_branch_id']);
            $to = $lockedBranches->get((int) $data['to_branch_id']);

            if (!$from || !$to || $from->id === $to->id) {
                throw ValidationException::withMessages([
                    'to_branch_id' => ['Filiais de origem e destino devem ser válidas e distintas.'],
                ]);
            }

            $amount = (float) $data['amount'];
            if ((float) $from->cash_balance < $amount) {
                throw ValidationException::withMessages([
                    'amount' => ["Saldo insuficiente na {$from->name} para transferir R$ " . number_format($amount, 2, ',', '.')],
                ]);
            }

            $from->decrement('cash_balance', $amount);
            $to->increment('cash_balance', $amount);

            $transfer = BranchTransfer::create([
                'from_branch_id' => $from->id,
                'to_branch_id' => $to->id,
                'transfer_date' => $data['transfer_date'],
                'description' => $data['description'],
                'amount' => $amount,
            ]);

            ErpAuditLog::create([
                'action' => 'INTER_BRANCH_TRANSFER',
                'entity_type' => 'BranchTransfer',
                'entity_id' => (string) $transfer->id,
                'summary' => "Transferência inter-filiais de R$ " . number_format($amount, 2, ',', '.') . " ({$from->code} → {$to->code})",
            ]);

            return $transfer->load(['fromBranch', 'toBranch']);
        });
    }

    public function closePeriod(string $periodYm, string $closedBy = 'Controller', ?string $notes = null): PeriodClosure
    {
        return DB::transaction(function () use ($periodYm, $closedBy, $notes) {
            $closure = PeriodClosure::firstOrCreate(
                ['period_ym' => $periodYm],
                ['closed_by' => $closedBy, 'notes' => $notes]
            );

            ErpAuditLog::create([
                'action' => 'PERIOD_CLOSED',
                'entity_type' => 'PeriodClosure',
                'entity_id' => (string) $closure->id,
                'summary' => "Competência {$periodYm} encerrada por {$closedBy}.",
            ]);

            return $closure;
        });
    }

    public function buildDashboardSummary(?int $branchId = null): array
    {
        $branches = Branch::with('costCenters')->get();
        $selectedBranches = $branchId ? $branches->where('id', $branchId) : $branches;

        $entriesQuery = LedgerEntry::with(['branch', 'costCenter'])->orderByDesc('due_date')->orderByDesc('id');
        if ($branchId) {
            $entriesQuery->where('branch_id', $branchId);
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
            $ccQuery->where('branch_id', $branchId);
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
                    'detail' => "Executado {$pct}% do teto mensal (R$ " . number_format($spent, 2, ',', '.') . " / R$ " . number_format($budget, 2, ',', '.') . ").",
                ];
            } elseif ($pct >= 85) {
                $alerts[] = [
                    'severity' => 'WARNING',
                    'branch' => $cc->branch->name,
                    'title' => "Atenção orçamentária: {$cc->name}",
                    'detail' => "Consumo em {$pct}% do orçamento previsto para o mês.",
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
            $runwayDays = round(((float) $br->cash_balance) / $dailyBurn);
            if ($runwayDays < 20) {
                $alerts[] = [
                    'severity' => 'WARNING',
                    'branch' => $br->name,
                    'title' => "Liquidez restrita na {$br->name}",
                    'detail' => "Caixa atual cobre aproximadamente {$runwayDays} dias de operação no ritmo corrente.",
                ];
            }
        }

        return [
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
            'transfers' => BranchTransfer::with(['fromBranch', 'toBranch'])->orderByDesc('transfer_date')->orderByDesc('id')->limit(50)->get(),
            'closures' => PeriodClosure::orderByDesc('period_ym')->get(),
            'auditLogs' => ErpAuditLog::orderByDesc('id')->limit(60)->get(),
        ];
    }
}
