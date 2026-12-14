<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Branch extends Model
{
    protected $fillable = ['code', 'name', 'city', 'state', 'cash_balance', 'tax_rate'];

    public function costCenters()
    {
        return $this->hasMany(CostCenter::class);
    }

    public function entries()
    {
        return $this->hasMany(LedgerEntry::class);
    }
}
