<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ScanController;
Route::view('/', 'dashboard')->name('dashboard');
Route::get('/api/scans',[ScanController::class,'index']);
Route::post('/api/scan',[ScanController::class,'store'])->middleware('throttle:3,1');

Route::post('/api/scan/ai',[ScanController::class,'ai'])->middleware('throttle:5,1');
