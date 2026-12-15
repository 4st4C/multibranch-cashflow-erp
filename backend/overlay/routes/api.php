<?php

use App\Http\Controllers\ErpDashboardController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => ['status' => 'ok', 'service' => 'multibranch-cashflow-erp']);
Route::get('/dashboard', [ErpDashboardController::class, 'summary']);
Route::post('/entries', [ErpDashboardController::class, 'storeEntry']);
Route::patch('/entries/{entry}/settle', [ErpDashboardController::class, 'settleEntry']);
Route::post('/transfers', [ErpDashboardController::class, 'storeTransfer']);
Route::post('/periods/close', [ErpDashboardController::class, 'closePeriod']);
