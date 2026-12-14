<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\CostCenter;
use App\Models\LedgerEntry;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (Branch::count() > 0) {
            return;
        }

        $mga = Branch::create([
            'code' => 'PR-MGA',
            'name' => 'Matriz Maringá',
            'city' => 'Maringá',
            'state' => 'PR',
            'cash_balance' => 148500.00,
            'tax_rate' => 0.1133,
        ]);

        $cac = Branch::create([
            'code' => 'PR-CAC',
            'name' => 'Filial Cascavel',
            'city' => 'Cascavel',
            'state' => 'PR',
            'cash_balance' => 42300.00,
            'tax_rate' => 0.1133,
        ]);

        $lda = Branch::create([
            'code' => 'PR-LDA',
            'name' => 'Filial Londrina',
            'city' => 'Londrina',
            'state' => 'PR',
            'cash_balance' => 86900.00,
            'tax_rate' => 0.1133,
        ]);

        $ccEngMga = CostCenter::create(['branch_id' => $mga->id, 'code' => 'CC-101', 'name' => 'Engenharia & Homologação', 'monthly_budget' => 45000]);
        $ccOpsMga = CostCenter::create(['branch_id' => $mga->id, 'code' => 'CC-102', 'name' => 'Operações & Frota Técnica', 'monthly_budget' => 28000]);
        $ccEngCac = CostCenter::create(['branch_id' => $cac->id, 'code' => 'CC-201', 'name' => 'Implantação & Campo Oeste', 'monthly_budget' => 32000]);
        $ccComLda = CostCenter::create(['branch_id' => $lda->id, 'code' => 'CC-301', 'name' => 'Comercial & Pós-Venda Norte', 'monthly_budget' => 25000]);

        $rows = [
            [$mga->id, $ccEngMga->id, '2026-12-02', 'Faturamento Usina Fotovoltaica 150 kWp', 'Agroindustrial Cocamar', 'REVENUE', 'SETTLED', 184000.00],
            [$mga->id, $ccEngMga->id, '2026-12-04', 'Aquisição Inversores Híbridos & Baterias LFP', 'Distribuidora Solar Brasil', 'DIRECT_COST', 'SETTLED', 41200.00],
            [$mga->id, $ccOpsMga->id, '2026-12-06', 'Manutenção Frota & Combustível Equipes', 'Rede Postos Ipiranga', 'OPEX', 'SETTLED', 14800.00],
            [$mga->id, $ccEngMga->id, '2026-12-18', 'Medição 2ª Etapa Projeto Industrial', 'Metalúrgica Paraná', 'REVENUE', 'OPEN', 62500.00],

            [$cac->id, $ccEngCac->id, '2026-12-03', 'Contrato Sistema Híbrido Aviário', 'Cooperativa Coopavel', 'REVENUE', 'SETTLED', 96000.00],
            [$cac->id, $ccEngCac->id, '2026-12-08', 'Estruturas Metálicas & Cabos CC 6mm', 'Inox Oeste Suprimentos', 'DIRECT_COST', 'SETTLED', 34500.00],
            [$cac->id, $ccEngCac->id, '2026-12-20', 'Locação Munck & Guindaste Instalação', 'Locadora Oeste', 'OPEX', 'OPEN', 9800.00],

            [$lda->id, $ccComLda->id, '2026-12-05', 'Projeto Comercial & Armazenamento BESS', 'Hospital Evangélico Norte', 'REVENUE', 'SETTLED', 128000.00],
            [$lda->id, $ccComLda->id, '2026-12-09', 'Módulos Monocristalinos N-Type 580W', 'WEG Solar Distribuição', 'DIRECT_COST', 'SETTLED', 22100.00],
            [$lda->id, $ccComLda->id, '2026-12-11', 'Tarifas Bancárias & Antecipação Recebíveis', 'Banco do Brasil PJ', 'FINANCIAL', 'SETTLED', 3450.00],
        ];

        foreach ($rows as $r) {
            LedgerEntry::create([
                'branch_id' => $r[0],
                'cost_center_id' => $r[1],
                'due_date' => $r[2],
                'description' => $r[3],
                'counterparty' => $r[4],
                'dre_group' => $r[5],
                'status' => $r[6],
                'amount' => $r[7],
            ]);
        }
    }
}
