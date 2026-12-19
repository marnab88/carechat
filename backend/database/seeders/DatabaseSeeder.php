<?php

namespace Database\Seeders;

use App\Models\Appointment;
use App\Models\Contact;
use App\Models\Conversation;
use App\Models\Department;
use App\Models\Doctor;
use App\Models\KbArticle;
use App\Models\Message;
use App\Models\MessageTemplate;
use App\Models\Patient;
use App\Models\Payment;
use App\Models\ScheduleSession;
use App\Models\Tenant;
use App\Models\User;
use App\Support\CurrentTenant;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

/**
 * Demo clinic for sales demos: php artisan migrate:fresh --seed
 * Logins (password: Demo@1234): owner@demo.clinic · reception@demo.clinic · doctor@demo.clinic
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->templates();

        $tenant = Tenant::create([
            'name' => 'Sunrise Multispeciality Clinic',
            'slug' => 'sunrise',
            'type' => 'polyclinic',
            'plan' => 'clinic',
            'phone' => '+91 98765 43210',
            'email' => 'hello@sunriseclinic.in',
            'address' => 'Plot 21, Saheed Nagar, Bhubaneswar, Odisha 751007',
            'maps_url' => 'https://maps.google.com/?q=Saheed+Nagar+Bhubaneswar',
            'languages' => ['en', 'hi', 'or'],
            'wa_display_number' => '+91 98765 43210',
            'settings' => ['owner_numbers' => ['919876543210'], 'review_link' => 'https://g.page/r/demo-review'],
            'trial_ends_at' => now()->addDays(14),
            'city' => 'Bhubaneswar',
            'onboarded_at' => now(),
        ]);

        CurrentTenant::run($tenant, fn () => $this->clinic($tenant));
    }

    private function clinic(Tenant $tenant): void
    {
        $depts = collect([
            ['General Medicine', ['fever', 'cold', 'cough', 'bp', 'sugar', 'diabetes', 'weakness', 'checkup', 'check-up', 'bukhar']],
            ['Paediatrics', ['child', 'baby', 'kid', 'vaccination', 'vaccine', 'bacha', 'bachcha']],
            ['Dental', ['tooth', 'teeth', 'dental', 'gum', 'braces', 'root canal', 'daant']],
            ['Dermatology', ['skin', 'rash', 'acne', 'hair fall', 'pimple', 'allergy']],
            ['Gynaecology', ['pregnancy', 'periods', 'gynae', 'women']],
        ])->mapWithKeys(fn ($d) => [$d[0] => Department::create(['name' => $d[0], 'keywords' => $d[1]])]);

        $doctors = collect([
            ['Dr. Ananya Mishra', 'General Physician', 'MBBS, MD', 'General Medicine', 500, '#10b981', 'token'],
            ['Dr. Rohan Patnaik', 'Paediatrician', 'MBBS, DCH', 'Paediatrics', 600, '#6366f1', 'slot'],
            ['Dr. Sneha Das', 'Dental Surgeon', 'BDS, MDS', 'Dental', 400, '#f59e0b', 'slot'],
            ['Dr. Vikram Rao', 'Dermatologist', 'MBBS, MD (Derm)', 'Dermatology', 700, '#ec4899', 'slot'],
            ['Dr. Priya Sahoo', 'Gynaecologist', 'MBBS, MS (OBG)', 'Gynaecology', 800, '#0ea5e9', 'token'],
        ])->map(function ($d) use ($depts) {
            $doctor = Doctor::create([
                'name' => $d[0], 'speciality' => $d[1], 'qualification' => $d[2],
                'department_id' => $depts[$d[3]]->id, 'fee' => $d[4], 'followup_fee' => (int) ($d[4] / 2),
                'followup_days' => 7, 'avg_consult_min' => 8, 'color' => $d[5],
            ]);
            foreach (range(1, 6) as $weekday) { // Mon–Sat
                ScheduleSession::create([
                    'doctor_id' => $doctor->id, 'weekday' => $weekday, 'start_time' => '10:00', 'end_time' => '13:30',
                    'mode' => $d[6], 'slot_minutes' => 10, 'max_tokens' => $d[6] === 'token' ? 30 : null, 'online_quota' => $d[6] === 'token' ? 20 : null,
                ]);
                if ($weekday !== 6) {
                    ScheduleSession::create([
                        'doctor_id' => $doctor->id, 'weekday' => $weekday, 'start_time' => '17:00', 'end_time' => '20:30',
                        'mode' => $d[6], 'slot_minutes' => 10, 'max_tokens' => $d[6] === 'token' ? 30 : null, 'online_quota' => $d[6] === 'token' ? 20 : null,
                    ]);
                }
            }
            // Sunday morning OPD for general medicine so demos work any day of the week
            ScheduleSession::create(['doctor_id' => $doctor->id, 'weekday' => 0, 'start_time' => '09:00', 'end_time' => '21:00', 'mode' => $d[6], 'slot_minutes' => 10, 'max_tokens' => $d[6] === 'token' ? 60 : null]);

            return $doctor;
        });

        $password = 'Demo@1234';
        User::create(['tenant_id' => $tenant->id, 'name' => 'Arnab Mohanty', 'email' => 'owner@demo.clinic', 'role' => 'owner', 'password' => $password]);
        User::create(['tenant_id' => $tenant->id, 'name' => 'Rekha (Front desk)', 'email' => 'reception@demo.clinic', 'role' => 'reception', 'password' => $password]);
        User::create(['tenant_id' => $tenant->id, 'name' => $doctors[0]->name, 'email' => 'doctor@demo.clinic', 'role' => 'doctor', 'doctor_id' => $doctors[0]->id, 'password' => $password]);

        foreach ([
            ['What are the clinic timings?', 'Mon–Fri 10:00 AM–1:30 PM and 5:00–8:30 PM; Saturday 10:00 AM–1:30 PM; Sunday 9 AM–9 PM (limited OPD).', 'Timings'],
            ['Where is the clinic?', 'Plot 21, Saheed Nagar, Bhubaneswar — opposite Ram Mandir lane. Free parking for 2-wheelers and 6 cars.', 'Location'],
            ['Do you accept insurance / cashless?', 'We accept cashless for Star Health, HDFC Ergo and Niva Bupa for day-care procedures. OPD consultation is paid at the clinic.', 'Billing'],
            ['How do I pay?', 'UPI, cards and cash at the desk. Online UPI payment on WhatsApp for advance bookings.', 'Billing'],
            ['Is there a lab?', 'Yes, an in-house sample collection centre (7:30 AM–7 PM). Most reports come on WhatsApp the same evening.', 'Services'],
            ['Is follow-up free?', 'Follow-up with the same doctor within 7 days is charged at half the consultation fee.', 'Billing'],
        ] as [$q, $a, $cat]) {
            KbArticle::create(['question' => $q, 'answer' => $a, 'category' => $cat]);
        }

        $this->patientsAndActivity($doctors);
    }

    private function patientsAndActivity($doctors): void
    {
        $people = [
            ['Ramesh Kumar', 52, 'male'], ['Sunita Behera', 34, 'female'], ['Aarav Nayak', 6, 'male'], ['Pooja Sharma', 28, 'female'],
            ['Manoj Swain', 61, 'male'], ['Kavya Reddy', 24, 'female'], ['Imran Khan', 45, 'male'], ['Lipika Mohapatra', 39, 'female'],
            ['Deepak Jena', 30, 'male'], ['Ishita Pradhan', 4, 'female'], ['Sanjay Rout', 48, 'male'], ['Meera Iyer', 57, 'female'],
            ['Harish Panda', 66, 'male'], ['Neha Gupta', 31, 'female'], ['Subhashree Dash', 26, 'female'], ['Arjun Singh', 37, 'male'],
            ['Bhavna Tripathy', 43, 'female'], ['Rahul Verma', 29, 'male'], ['Ankita Sethi', 33, 'female'], ['Gopal Biswal', 70, 'male'],
        ];
        $patients = collect($people)->map(function ($p, $i) {
            $contact = Contact::create([
                'phone' => '9198'.str_pad((string) (61000000 + $i * 7919), 8, '0', STR_PAD_LEFT),
                'name' => $p[0], 'language' => $i % 3 === 0 ? 'hi' : 'en',
                'opt_in_status' => 'opted_in', 'consent_version' => 'v1', 'consent_at' => now()->subDays(rand(1, 60)),
                'source' => ['qr', 'ctwa_ad', 'website', 'walk_in'][$i % 4],
            ]);

            return Patient::create(['contact_id' => $contact->id, 'name' => $p[0], 'age' => $p[1], 'gender' => $p[2], 'relation' => 'self']);
        });

        // History for the trend chart (last 13 days)
        foreach (range(13, 1) as $daysAgo) {
            $date = today()->subDays($daysAgo);
            $count = rand(14, 26);
            for ($n = 0; $n < $count; $n++) {
                $doctor = $doctors->random();
                $session = $doctor->sessions()->where('weekday', $date->dayOfWeek)->first();
                if (! $session) {
                    continue;
                }
                $status = rand(1, 100) <= 9 ? 'no_show' : (rand(1, 100) <= 6 ? 'cancelled' : 'done');
                Appointment::create([
                    'doctor_id' => $doctor->id, 'patient_id' => $patients->random()->id, 'schedule_session_id' => $session->id,
                    'date' => $date, 'slot_time' => $session->mode === 'slot' ? Carbon::parse($session->start_time)->addMinutes(10 * ($n % 20))->format('H:i') : null,
                    'token_no' => $n + 1, 'status' => $status, 'source' => rand(1, 100) <= 68 ? 'whatsapp' : 'walk_in',
                    'fee' => $doctor->fee, 'created_at' => $date->copy()->subDay(),
                    'called_at' => $status === 'done' ? $date->copy()->setTime(11, 0) : null,
                    'completed_at' => $status === 'done' ? $date->copy()->setTime(11, 8) : null,
                ]);
            }
        }

        // Today: a realistic live queue per doctor
        $reasons = ['Fever since 2 days', 'BP check-up', 'Child vaccination', 'Tooth pain', 'Skin rash', 'Follow up', 'Cough and cold', 'Routine check-up'];
        $today = today();
        foreach ($doctors as $di => $doctor) {
            $session = $doctor->sessions()->where('weekday', $today->dayOfWeek)->orderBy('start_time')->first();
            if (! $session) {
                continue;
            }
            $statuses = ['done', 'done', 'done', 'in_consult', 'arrived', 'arrived', 'confirmed', 'booked', 'booked', 'booked'];
            foreach ($statuses as $k => $status) {
                $patient = $patients[($di * 4 + $k) % $patients->count()];
                $appt = Appointment::create([
                    'doctor_id' => $doctor->id, 'patient_id' => $patient->id, 'schedule_session_id' => $session->id,
                    'date' => $today, 'slot_time' => $session->mode === 'slot' ? Carbon::parse($session->start_time)->addMinutes(10 * $k)->format('H:i') : null,
                    'token_no' => $k + 1, 'status' => $status, 'source' => $k % 4 === 2 ? 'walk_in' : 'whatsapp',
                    'reason' => $reasons[($di + $k) % count($reasons)], 'fee' => $doctor->fee,
                    'payment_status' => $k % 3 === 0 ? 'paid' : 'none',
                    'arrived_at' => in_array($status, ['arrived', 'in_consult', 'done']) ? now()->subMinutes(60 - $k * 5) : null,
                    'called_at' => in_array($status, ['in_consult', 'done']) ? now()->subMinutes(40 - $k * 8) : null,
                    'completed_at' => $status === 'done' ? now()->subMinutes(32 - $k * 8) : null,
                    'confirmed_at' => $status === 'confirmed' ? now()->subHours(3) : null,
                ]);
                if ($appt->payment_status === 'paid') {
                    Payment::create(['appointment_id' => $appt->id, 'amount' => $doctor->fee, 'method' => 'upi', 'status' => 'paid', 'paid_at' => now()->subHours(rand(1, 20)), 'order_id' => 'plink_demo_'.$appt->id]);
                }
            }
        }

        $this->conversations($patients, $doctors);
    }

    private function conversations($patients, $doctors): void
    {
        $scripts = [
            [$patients[1], 'ai', null, [
                ['in', 'Hi, I need appointment for fever'],
                ['out', "Hello Sunita! 👋 I'm Asha, the virtual assistant of *Sunrise Multispeciality Clinic*. Who is the appointment for?"],
                ['in', 'Sunita Behera'],
                ['out', '📅 Choose a date for *Dr. Ananya Mishra*: Today · Tomorrow · Mon, 21 Dec'],
                ['in', 'Today'],
                ['out', "✅ *Appointment confirmed*\n👤 Sunita Behera\n🩺 Dr. Ananya Mishra\n📅 Today · Token 7\n🔖 Booking ID SUN4821"],
            ]],
            [$patients[6], 'human', 'medical_question', [
                ['in', 'Doctor ne jo dawai di thi usse chakkar aa raha hai, kya karu?'],
                ['out', '🙋 Connecting you to our team. A staff member will reply here shortly.'],
            ]],
            [$patients[2], 'ai', null, [
                ['in', '🎤 Voice note', 'Mere bete ka vaccination karwana hai kal subah'],
                ['out', 'Sure! Dr. Rohan Patnaik (Paediatrician) has slots tomorrow morning. Please choose a time 👇'],
                ['in', '10:30 AM'],
                ['out', "✅ *Appointment confirmed* — Aarav Nayak with Dr. Rohan Patnaik, Tomorrow at 10:30 AM."],
            ]],
            [$patients[3], 'ai', null, [
                ['in', 'STATUS'],
                ['out', "🎟 Pooja Sharma — Token *8* with Dr. Ananya Mishra\nNow serving token 4. 3 ahead · approx. *24 min*"],
            ]],
            [$patients[11], 'human', 'complaint', [
                ['in', 'I waited 1 hour yesterday, very bad experience'],
                ['out', '🙋 Connecting you to our team. A staff member will reply here shortly.'],
            ]],
            [$patients[8], 'ai', null, [
                ['in', 'What are your timings on Sunday?'],
                ['out', 'On Sunday we run a limited OPD from 9 AM to 9 PM. Would you like to book a slot? 😊'],
            ]],
        ];

        foreach ($scripts as $i => [$patient, $mode, $reason, $lines]) {
            $conv = Conversation::create([
                'contact_id' => $patient->contact_id, 'mode' => $mode, 'handoff_reason' => $reason,
                'unread_count' => $mode === 'human' ? 1 : 0, 'state' => [],
                'last_inbound_at' => now()->subMinutes(5 + $i * 11), 'last_message_at' => now()->subMinutes(4 + $i * 11),
            ]);
            foreach ($lines as $j => $line) {
                Message::create([
                    'conversation_id' => $conv->id, 'direction' => $line[0], 'sender' => $line[0] === 'in' ? 'patient' : 'ai',
                    'type' => isset($line[2]) ? 'audio' : 'text', 'body' => $line[1], 'transcript' => $line[2] ?? null,
                    'status' => $line[0] === 'in' ? 'received' : 'read',
                    'created_at' => now()->subMinutes(5 + $i * 11 + (count($lines) - $j)), 'updated_at' => now(),
                ]);
            }
        }
    }

    private function templates(): void
    {
        $t = [
            ['booking_confirmed', 'utility', "Hi {{1}}, your appointment with {{2}} is confirmed for {{3}}. Booking ID: {{4}}. Reply STATUS on the day for your live queue position."],
            ['appointment_reminder', 'utility', "Reminder: {{1}} has an appointment with {{2}} on {{3}}. Please confirm you are coming."],
            ['queue_near_turn', 'utility', "Your turn is near! Token {{1}} — {{2}} patient(s) ahead, about {{3}} min. Please reach the clinic now."],
            ['doctor_delay', 'utility', "{{1}} is running about {{2}} minutes late today. Your booking ({{3}}) is safe."],
            ['session_cancelled', 'utility', "Sorry, {{1}} is unavailable on {{2}}. Your booking is cancelled. Reply BOOK to choose a new time."],
            ['document_ready', 'utility', "Hi {{1}}, your {{2}} is ready: {{3}}"],
            ['feedback_request', 'utility', "Hi {{1}}, how was your visit with {{2}}? Reply with a rating from 1 to 5."],
            ['missed_appointment', 'utility', "We missed you today, {{1}}. Reply BOOK to choose a new time with {{2}}."],
            ['owner_daily_brief', 'utility', "Daily summary for {{1}}: {{2}}"],
            ['health_camp', 'marketing', "Free health check-up camp at {{1}} on {{2}}. Reply BOOK to reserve your slot."],
        ];
        foreach ($t as [$name, $category, $body]) {
            MessageTemplate::create(['name' => $name, 'category' => $category, 'body' => $body, 'status' => 'approved']);
        }
    }
}
