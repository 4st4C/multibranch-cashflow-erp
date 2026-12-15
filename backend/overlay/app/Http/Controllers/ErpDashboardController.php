<?php

namespace App\Http\Controllers;

use App\Models\LedgerEntry;
use App\Services\CashflowService;
use Illuminate\Http\Request;

class ErpDashboardController extends Controller
{
    public function __construct(private readonly CashflowService $cashflow) {}

    public function summary(Request $request)
    {
        $branchId = $request->query('branch_id') ? (int) $request->query('branch_id') : null;
        return response()->json($this->cashflow->buildDashboardSummary($branchId));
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

        return response()->json($this->cashflow->createEntry($data), 201);
    }

    public function settleEntry(LedgerEntry $entry)
    {
        return response()->json($this->cashflow->settleEntry($entry));
    }

    public function storeTransfer(Request $request)
    {
        $data = $request->validate([
            'from_branch_id' => 'required|exists:branches,id',
            'to_branch_id' => 'required|exists:branches,id|different:from_branch_id',
            'transfer_date' => 'required|date',
            'description' => 'required|string|max:255',
            'amount' => 'required|numeric|min:0.01',
        ]);

        return response()->json($this->cashflow->transferBetweenBranches($data), 201);
    }

    public function closePeriod(Request $request)
    {
        $data = $request->validate([
            'period_ym' => ['required', 'regex:/^\d{4}-\d{2}$/'],
            'closed_by' => 'nullable|string|max:100',
            'notes' => 'nullable|string|max:300',
        ]);

        $closure = $this->cashflow->closePeriod(
            $data['period_ym'],
            $data['closed_by'] ?? 'Controller',
            $data['notes'] ?? null
        );

        return response()->json($closure, 201);
    }
}
