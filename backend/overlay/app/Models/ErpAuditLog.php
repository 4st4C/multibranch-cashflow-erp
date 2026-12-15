<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ErpAuditLog extends Model
{
    protected $fillable = ['action', 'entity_type', 'entity_id', 'summary'];
}
