<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('conversations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('contact_id')->constrained()->cascadeOnDelete();
            $table->string('mode')->default('ai'); // ai | human
            $table->string('handoff_reason')->nullable(); // red_flag | medical_question | requested | low_confidence | complaint | payment
            $table->foreignId('assigned_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->json('state')->nullable(); // booking draft, selected patient, etc.
            $table->timestamp('last_inbound_at')->nullable(); // opens the 24h customer-service window
            $table->timestamp('last_message_at')->nullable();
            $table->unsignedInteger('unread_count')->default(0);
            $table->timestamps();
            $table->unique(['tenant_id', 'contact_id']);
        });

        Schema::create('messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('conversation_id')->constrained()->cascadeOnDelete();
            $table->string('direction'); // in | out
            $table->string('sender')->default('patient'); // patient | ai | staff | system
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('type')->default('text'); // text | audio | image | document | interactive | template | order
            $table->text('body')->nullable();
            $table->text('transcript')->nullable();
            $table->json('payload')->nullable();
            $table->string('wa_message_id')->nullable()->unique();
            $table->string('status')->default('received'); // received | queued | sent | delivered | read | failed
            $table->string('template_name')->nullable();
            $table->string('cost_category')->nullable(); // service | utility | marketing | authentication
            $table->timestamps();
            $table->index(['conversation_id', 'created_at']);
        });

        Schema::create('ai_runs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('message_id')->nullable()->constrained()->nullOnDelete();
            $table->string('model')->nullable();
            $table->string('prompt_version')->default('v1');
            $table->json('tool_calls')->nullable();
            $table->unsignedInteger('latency_ms')->nullable();
            $table->unsignedInteger('input_tokens')->nullable();
            $table->unsignedInteger('output_tokens')->nullable();
            $table->string('handoff_reason')->nullable();
            $table->text('error')->nullable();
            $table->timestamps();
        });

        Schema::create('kb_articles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('question');
            $table->text('answer');
            $table->string('category')->nullable();
            $table->timestamps();
        });

        Schema::create('message_templates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->nullable()->constrained()->cascadeOnDelete(); // null = global library
            $table->string('name');
            $table->string('language', 10)->default('en');
            $table->string('category')->default('utility');
            $table->string('status')->default('approved'); // draft | pending | approved | rejected
            $table->text('body');
            $table->json('buttons')->nullable();
            $table->timestamps();
        });

        Schema::create('campaigns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('template_name');
            $table->string('category')->default('utility');
            $table->json('segment')->nullable();
            $table->timestamp('scheduled_at')->nullable();
            $table->string('status')->default('draft');
            $table->unsignedInteger('recipients')->default(0);
            $table->decimal('cost_estimate', 10, 2)->default(0);
            $table->timestamps();
        });

        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action');
            $table->string('entity_type')->nullable();
            $table->unsignedBigInteger('entity_id')->nullable();
            $table->json('changes')->nullable();
            $table->string('ip', 45)->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        foreach (['audit_logs', 'campaigns', 'message_templates', 'kb_articles', 'ai_runs', 'messages', 'conversations'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
