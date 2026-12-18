<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('branches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->text('address')->nullable();
            $table->string('maps_url')->nullable();
            $table->decimal('lat', 10, 7)->nullable();
            $table->decimal('lng', 10, 7)->nullable();
            $table->json('timings')->nullable();
            $table->timestamps();
        });

        Schema::create('departments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            // Plain-language words patients use, so the AI can map "tooth pain" -> Dental (no diagnosis)
            $table->json('keywords')->nullable();
            $table->timestamps();
        });

        Schema::create('doctors', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('department_id')->nullable()->constrained()->nullOnDelete();
            $table->string('name');
            $table->string('speciality')->nullable();
            $table->string('qualification')->nullable();
            $table->string('phone')->nullable(); // for doctor WhatsApp commands (LATE 30, LEAVE ...)
            $table->unsignedInteger('fee')->default(0);           // INR
            $table->unsignedInteger('followup_fee')->default(0);  // INR
            $table->unsignedSmallInteger('followup_days')->default(7);
            $table->unsignedSmallInteger('avg_consult_min')->default(10); // learned over time
            $table->string('photo_url')->nullable();
            $table->string('color')->nullable();
            $table->boolean('is_active')->default(true);
            $table->unsignedSmallInteger('running_late_min')->default(0);
            $table->timestamps();
        });

        Schema::create('schedule_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('weekday'); // 0 = Sunday ... 6 = Saturday
            $table->time('start_time');
            $table->time('end_time');
            $table->string('mode')->default('slot'); // slot | token
            $table->unsignedSmallInteger('slot_minutes')->default(10);
            $table->unsignedSmallInteger('max_tokens')->nullable();
            $table->unsignedSmallInteger('online_quota')->nullable(); // reserve the rest for walk-ins
            $table->timestamps();
            $table->index(['doctor_id', 'weekday']);
        });

        Schema::create('doctor_leaves', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('doctor_id')->nullable()->constrained()->cascadeOnDelete(); // null = whole clinic holiday
            $table->date('from_date');
            $table->date('to_date');
            $table->string('reason')->nullable();
            $table->timestamps();
        });

        // One row per WhatsApp number that has talked to the clinic.
        Schema::create('contacts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('phone', 20);
            $table->string('name')->nullable();
            $table->string('language', 10)->default('en');
            $table->string('opt_in_status')->default('pending'); // pending | opted_in | opted_out
            $table->string('consent_version')->nullable();
            $table->timestamp('consent_at')->nullable();
            $table->unsignedSmallInteger('no_show_count')->default(0);
            $table->string('source')->nullable(); // qr | ctwa_ad | website | walk_in | missed_call
            $table->json('tags')->nullable();
            $table->timestamps();
            $table->unique(['tenant_id', 'phone']);
        });

        // Self + family members on the same number.
        Schema::create('patients', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('contact_id')->nullable()->constrained()->nullOnDelete();
            $table->string('name');
            $table->string('relation')->default('self'); // self | mother | father | child | spouse | other
            $table->string('gender', 10)->nullable();
            $table->date('dob')->nullable();
            $table->unsignedSmallInteger('age')->nullable();
            $table->string('abha_id')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('appointments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->foreignId('schedule_session_id')->nullable()->constrained()->nullOnDelete();
            $table->string('booking_code', 12)->unique();
            $table->date('date');
            $table->time('slot_time')->nullable();
            $table->unsignedSmallInteger('token_no')->nullable();
            $table->string('visit_type')->default('new'); // new | followup
            $table->string('status')->default('booked');
            // held | booked | confirmed | arrived | in_consult | done | no_show | cancelled
            $table->string('source')->default('whatsapp'); // whatsapp | walk_in | reception | website
            $table->text('reason')->nullable();
            $table->unsignedInteger('fee')->default(0);
            $table->string('payment_status')->default('none'); // none | pending | paid | refunded
            $table->timestamp('held_until')->nullable();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('arrived_at')->nullable();
            $table->timestamp('called_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->string('cancel_reason')->nullable();
            $table->date('followup_date')->nullable();
            $table->timestamp('reminder_24h_sent_at')->nullable();
            $table->timestamp('reminder_2h_sent_at')->nullable();
            $table->timestamp('near_turn_sent_at')->nullable();
            $table->timestamps();
            $table->index(['tenant_id', 'date', 'status']);
            $table->index(['doctor_id', 'date']);
        });

        Schema::create('queue_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('appointment_id')->constrained()->cascadeOnDelete();
            $table->string('event'); // arrived | called | skipped | done | no_show
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('appointment_id')->nullable()->constrained()->nullOnDelete();
            $table->string('gateway')->default('razorpay');
            $table->string('order_id')->nullable()->index();
            $table->string('payment_id')->nullable();
            $table->unsignedInteger('amount'); // INR
            $table->string('method')->nullable(); // upi | card | cash
            $table->string('status')->default('created'); // created | paid | failed | refunded
            $table->timestamp('paid_at')->nullable();
            $table->json('meta')->nullable();
            $table->timestamps();
        });

        Schema::create('documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->foreignId('appointment_id')->nullable()->constrained()->nullOnDelete();
            $table->string('type'); // prescription | report | bill
            $table->string('title')->nullable();
            $table->string('path');
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['documents', 'payments', 'queue_events', 'appointments', 'patients', 'contacts', 'doctor_leaves', 'schedule_sessions', 'doctors', 'departments', 'branches'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
