<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Services\NotificationService;
use App\Services\QueueService;
use Illuminate\Http\Request;

class QueueController extends Controller
{
    public function __construct(private QueueService $queue) {}

    public function board()
    {
        return $this->queue->board();
    }

    public function arrive(Request $request, Appointment $appointment)
    {
        return $this->queue->arrive($appointment, $request->user()->id);
    }

    public function callNext(Request $request, Doctor $doctor)
    {
        return ['called' => $this->queue->callNext($doctor, $request->user()->id)?->load('patient')];
    }

    public function complete(Request $request, Appointment $appointment, NotificationService $notify)
    {
        $data = $request->validate(['followup_date' => ['nullable', 'date', 'after:today']]);
        $this->queue->complete($appointment, $request->user()->id);
        if (! empty($data['followup_date'])) {
            $appointment->update(['followup_date' => $data['followup_date']]);
        }

        return $appointment->fresh();
    }

    public function noShow(Request $request, Appointment $appointment)
    {
        return $this->queue->noShow($appointment, $request->user()->id);
    }

    public function status(Appointment $appointment)
    {
        return $this->queue->status($appointment);
    }
}
