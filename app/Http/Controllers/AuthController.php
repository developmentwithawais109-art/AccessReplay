<?php
namespace App\Http\Controllers;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rules\Password;
class AuthController {
 public function register(Request $request) {
  $request->merge(['email'=>mb_strtolower(trim((string)$request->input('email')))]);
  $data=$request->validate(['name'=>'required|string|max:100','email'=>'required|email|max:254|unique:users,email','password'=>['required','string','confirmed',Password::min(8),'max:72']]);
  try {$user=User::create($data);} catch(\Illuminate\Database\UniqueConstraintViolationException $e) {return back()->withErrors(['email'=>'Unable to register this email.'])->onlyInput('name','email');}
  Auth::login($user);$request->session()->regenerate();
  return redirect()->route('dashboard');
 }
 public function login(Request $request) {
  $request->merge(['email'=>mb_strtolower(trim((string)$request->input('email')))]);
  $data=$request->validate(['email'=>'required|email|max:254','password'=>'required|string|max:72']);
  if(!Auth::attempt($data))return back()->withErrors(['email'=>'Invalid email or password.'])->onlyInput('email');
  $request->session()->regenerate();
  return redirect()->intended(route('dashboard'));
 }
 public function logout(Request $request) {
  Auth::logout();$request->session()->invalidate();$request->session()->regenerateToken();
  return redirect()->route('login');
 }
}
