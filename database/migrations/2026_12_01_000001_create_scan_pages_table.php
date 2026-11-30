<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up(): void {
  Schema::create('scan_pages',function(Blueprint $t){
   $t->id();$t->foreignUuid('scan_id')->constrained('scans')->cascadeOnDelete();$t->string('url',2048);$t->string('url_hash',64);$t->string('result_url',2048)->nullable();$t->string('status',20)->default('pending');$t->unsignedInteger('issue_count')->default(0);$t->timestamps();$t->unique(['scan_id','url_hash']);$t->index(['scan_id','status']);
  });
 }
 public function down(): void {Schema::dropIfExists('scan_pages');}
};
