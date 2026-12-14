<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('branches', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->unique();
            $table->string('name');
            $table->string('city');
            $table->string('state', 2);
            $table->decimal('cash_balance', 14, 2)->default(0);
            $table->decimal('tax_rate', 5, 4)->default(0.1133);
            $table->timestamps();
        });

        Schema::create('cost_centers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->string('code', 20);
            $table->string('name');
            $table->decimal('monthly_budget', 14, 2)->default(0);
            $table->timestamps();
        });

        Schema::create('ledger_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->foreignId('cost_center_id')->constrained()->cascadeOnDelete();
            $table->date('due_date');
            $table->string('description');
            $table->string('counterparty');
            $table->enum('dre_group', ['REVENUE', 'DIRECT_COST', 'OPEX', 'FINANCIAL']);
            $table->enum('status', ['OPEN', 'SETTLED'])->default('SETTLED');
            $table->decimal('amount', 14, 2);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ledger_entries');
        Schema::dropIfExists('cost_centers');
        Schema::dropIfExists('branches');
    }
};
