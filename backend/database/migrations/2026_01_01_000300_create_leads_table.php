<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Demo / trial requests from the CareChat website (Pia) — our own sales pipeline.
        Schema::create('leads', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('clinic')->nullable();
            $table->string('phone', 20);
            $table->string('city')->nullable();
            $table->string('source')->default('website-pia');
            $table->string('page')->nullable();
            $table->string('status')->default('new'); // new | contacted | demo_done | trial | won | lost
            $table->text('notes')->nullable();
            $table->string('ip', 45)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('leads');
    }
};
