<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up(): void {
  Schema::create('scan_fix_suggestions',function(Blueprint $t){
   $t->id();$t->foreignUuid('scan_id')->constrained('scans')->cascadeOnDelete();$t->string('issue_key',64);$t->json('response');$t->timestamps();$t->unique(['scan_id','issue_key']);
  });
 }
 public function down(): void {Schema::dropIfExists('scan_fix_suggestions');}
};
