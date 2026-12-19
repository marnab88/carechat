<?php

use App\Http\Controllers\Api\AppointmentController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DoctorController;
use App\Http\Controllers\Api\InboxController;
use App\Http\Controllers\Api\PatientController;
use App\Http\Controllers\Api\PiaController;
use App\Http\Controllers\Api\QueueController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\WebhookController;
use Illuminate\Support\Facades\Route;

// ---- Public -------------------------------------------------------------
Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:20,1');
Route::post('auth/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
Route::post('auth/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:10,1');
Route::post('auth/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:10,1');

Route::get('webhooks/whatsapp', [WebhookController::class, 'verify']);
Route::post('webhooks/whatsapp', [WebhookController::class, 'receive']);
Route::post('webhooks/razorpay', [WebhookController::class, 'razorpay']);

// Pia — assistant on the public CareChat website
Route::post('pia/chat', [PiaController::class, 'chat'])->middleware('throttle:30,1');
Route::post('leads', [PiaController::class, 'lead'])->middleware('throttle:5,1');
Route::get('leads', [PiaController::class, 'leads'])->middleware('auth:sanctum');

// ---- Clinic staff (token auth, scoped to the user's clinic) --------------
Route::middleware(['auth:sanctum', 'tenant'])->group(function () {
    Route::get('auth/me', [AuthController::class, 'me']);
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::put('auth/profile', [AuthController::class, 'updateProfile']);
    Route::put('auth/password', [AuthController::class, 'changePassword']);
    Route::delete('auth/account', [AuthController::class, 'deleteAccount']);

    Route::get('dashboard', DashboardController::class);

    // Live OPD queue (reception console)
    Route::get('queue', [QueueController::class, 'board']);
    Route::post('queue/doctors/{doctor}/next', [QueueController::class, 'callNext']);
    Route::post('queue/appointments/{appointment}/arrive', [QueueController::class, 'arrive']);
    Route::post('queue/appointments/{appointment}/complete', [QueueController::class, 'complete']);
    Route::post('queue/appointments/{appointment}/no-show', [QueueController::class, 'noShow']);
    Route::get('queue/appointments/{appointment}/status', [QueueController::class, 'status']);

    // Appointments
    Route::get('appointments', [AppointmentController::class, 'index']);
    Route::post('appointments', [AppointmentController::class, 'store']);
    Route::get('appointments/{appointment}', [AppointmentController::class, 'show']);
    Route::patch('appointments/{appointment}', [AppointmentController::class, 'update']);
    Route::post('appointments/{appointment}/reschedule', [AppointmentController::class, 'reschedule']);
    Route::post('appointments/{appointment}/cancel', [AppointmentController::class, 'cancel']);

    // Doctors & schedules
    Route::get('doctors', [DoctorController::class, 'index']);
    Route::get('doctors/{doctor}', [DoctorController::class, 'show']);
    Route::get('doctors/{doctor}/availability', [DoctorController::class, 'availability']);
    Route::post('doctors/{doctor}/delay', [DoctorController::class, 'delay']);
    Route::post('doctors/{doctor}/leave', [DoctorController::class, 'leave'])->middleware('tenant:owner,admin,reception,doctor');

    // Patients
    Route::get('patients', [PatientController::class, 'index']);
    Route::get('patients/{patient}', [PatientController::class, 'show']);
    Route::patch('patients/{patient}', [PatientController::class, 'update']);
    Route::post('patients/{patient}/documents', [PatientController::class, 'uploadDocument']);

    // WhatsApp team inbox
    Route::get('inbox', [InboxController::class, 'index']);
    Route::get('inbox/{conversation}', [InboxController::class, 'show']);
    Route::post('inbox/{conversation}/reply', [InboxController::class, 'reply']);
    Route::post('inbox/{conversation}/takeover', [InboxController::class, 'takeover']);
    Route::post('inbox/{conversation}/handback', [InboxController::class, 'handback']);

    // Owner / admin only
    Route::middleware('tenant:owner,admin')->group(function () {
        Route::post('doctors', [DoctorController::class, 'store']);
        Route::put('doctors/{doctor}', [DoctorController::class, 'update']);
        Route::delete('doctors/{doctor}', [DoctorController::class, 'destroy']);
        Route::get('settings', [SettingsController::class, 'show']);
        Route::put('settings', [SettingsController::class, 'update']);
        Route::post('settings/whatsapp', [SettingsController::class, 'connectWhatsApp']);
        Route::post('settings/kb', [SettingsController::class, 'saveKb']);
        Route::delete('settings/kb/{article}', [SettingsController::class, 'deleteKb']);
        Route::post('settings/staff', [SettingsController::class, 'saveStaff']);
        Route::delete('settings/staff/{user}', [SettingsController::class, 'deleteStaff']);
        Route::post('onboarding/complete', [SettingsController::class, 'completeOnboarding']);
        Route::post('patients/{patient}/erase', [PatientController::class, 'erase']);
    });
});
