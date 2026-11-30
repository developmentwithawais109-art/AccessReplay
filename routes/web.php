<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ScanController;
use App\Http\Controllers\AuthController;
Route::view('/', 'home')->name('home');
Route::middleware('guest')->group(function(){
 Route::get('/login',fn()=>view('auth',['register'=>false]))->name('login');
 Route::get('/register',fn()=>view('auth',['register'=>true]))->name('register');
 Route::post('/login',[AuthController::class,'login'])->middleware('throttle:5,1')->name('login.store');
 Route::post('/register',[AuthController::class,'register'])->middleware('throttle:3,1')->name('register.store');
});
Route::middleware('auth')->group(function(){
 Route::view('/dashboard', 'dashboard')->name('dashboard');
 Route::post('/logout',[AuthController::class,'logout'])->name('logout');
 Route::get('/api/scans',[ScanController::class,'index']);
 Route::post('/api/scan',[ScanController::class,'store'])->middleware('throttle:3,1');
 Route::post('/api/scan/ai',[ScanController::class,'ai'])->middleware('throttle:5,1');
});
