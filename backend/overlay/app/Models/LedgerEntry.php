<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LedgerEntry extends Model
{
    protected $fillable = [
        'branch_id', 'cost_center_id', 'due_date', 'description',
        'counterparty', 'dre_group', 'status', 'amount'
    ];

    public function branch()
    {
        return $this->belongsTo(Branch::class);
    }

    public function costCenter()
    {
        return $this->belongsTo(CostCenter::class);
    }
}
