<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up(): void {
  Schema::create('scans', function(Blueprint $t) {
   $t->uuid('id')->primary();
   $t->string('target', 2048);
   $t->string('variant')->nullable();
   $t->string('status');
   $t->json('result')->nullable();
   $t->timestamps();
  });
 }
 public function down(): void { Schema::dropIfExists('scans'); }
};
