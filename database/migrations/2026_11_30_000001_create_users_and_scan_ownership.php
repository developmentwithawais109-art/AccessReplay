<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up(): void {
  Schema::create('users',function(Blueprint $t){
   $t->id();$t->string('name',100);$t->string('email',254)->unique();$t->string('password');$t->rememberToken();$t->timestamps();
  });
  Schema::table('scans',function(Blueprint $t){$t->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();$t->index(['user_id','status','created_at']);});
 }
 public function down(): void {
  Schema::table('scans',function(Blueprint $t){$t->dropIndex(['user_id','status','created_at']);$t->dropConstrainedForeignId('user_id');});
  Schema::dropIfExists('users');
 }
};
