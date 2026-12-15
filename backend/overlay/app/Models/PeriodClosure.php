<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PeriodClosure extends Model
{
    protected $fillable = ['period_ym', 'closed_by', 'notes'];
}
