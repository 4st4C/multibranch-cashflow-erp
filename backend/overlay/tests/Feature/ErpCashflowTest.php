<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\CostCenter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ErpCashflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_atomic_inter_branch_transfer_updates_both_balances_and_audit_log(): void
    {
        $mga = Branch::create(['code' => 'PR-MGA', 'name' => 'Matriz Maringá', 'city' => 'Maringá', 'state' => 'PR', 'cash_balance' => 100000]);
        $cac = Branch::create(['code' => 'PR-CAC', 'name' => 'Filial Cascavel', 'city' => 'Cascavel', 'state' => 'PR', 'cash_balance' => 20000]);

        $res = $this->postJson('/api/transfers', [
            'from_branch_id' => $mga->id,
            'to_branch_id' => $cac->id,
            'transfer_date' => '2026-12-15',
            'description' => 'Reforço de caixa operacional Oeste',
            'amount' => 15000,
        ]);

        $res->assertStatus(201);
        $this->assertEquals(85000.00, (float) $mga->fresh()->cash_balance);
        $this->assertEquals(35000.00, (float) $cac->fresh()->cash_balance);
        $this->assertDatabaseHas('erp_audit_logs', ['action' => 'INTER_BRANCH_TRANSFER']);
    }

    public function test_closed_period_blocks_retroactive_ledger_entries(): void
    {
        $mga = Branch::create(['code' => 'PR-MGA', 'name' => 'Matriz Maringá', 'city' => 'Maringá', 'state' => 'PR', 'cash_balance' => 50000]);
        $cc = CostCenter::create(['branch_id' => $mga->id, 'code' => 'CC-101', 'name' => 'Engenharia', 'monthly_budget' => 30000]);

        $this->postJson('/api/periods/close', ['period_ym' => '2026-11'])->assertStatus(201);

        $this->postJson('/api/entries', [
            'branch_id' => $mga->id,
            'cost_center_id' => $cc->id,
            'due_date' => '2026-11-20',
            'description' => 'Lançamento retroativo bloqueado',
            'counterparty' => 'Fornecedor X',
            'dre_group' => 'OPEX',
            'status' => 'SETTLED',
            'amount' => 5000,
        ])->assertStatus(422);
    }
}
