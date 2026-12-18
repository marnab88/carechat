<?php

return [

    'whatsapp' => [
        'graph_version' => env('WHATSAPP_GRAPH_VERSION', 'v21.0'),
        'verify_token' => env('WHATSAPP_VERIFY_TOKEN'),
        'app_secret' => env('WHATSAPP_APP_SECRET'),
        'default_phone_number_id' => env('WHATSAPP_DEFAULT_PHONE_NUMBER_ID'),
        'default_access_token' => env('WHATSAPP_DEFAULT_ACCESS_TOKEN'),
        'dry_run' => (bool) env('WHATSAPP_DRY_RUN', true),
    ],

    'ai' => [
        'enabled' => (bool) env('AI_ENABLED', false),
        'base_url' => env('AI_BASE_URL', 'https://api.openai.com/v1'),
        'api_key' => env('AI_API_KEY'),
        'model' => env('AI_MODEL', 'gpt-4o-mini'),
        'transcribe_model' => env('AI_TRANSCRIBE_MODEL', 'whisper-1'),
    ],

    'razorpay' => [
        'key_id' => env('RAZORPAY_KEY_ID'),
        'key_secret' => env('RAZORPAY_KEY_SECRET'),
        'webhook_secret' => env('RAZORPAY_WEBHOOK_SECRET'),
    ],

    'frontend_url' => env('FRONTEND_URL', 'http://localhost:3000'),
];
