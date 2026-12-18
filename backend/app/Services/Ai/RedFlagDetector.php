<?php

namespace App\Services\Ai;

use Illuminate\Support\Str;

/**
 * Detects emergency / sensitive language BEFORE any automation runs.
 * A match stops booking, sends emergency guidance and alerts staff (PRD flow F11).
 * The lexicon is deliberately broad; extend it per language with clinical review.
 */
class RedFlagDetector
{
    private const EMERGENCY = [
        // English
        'chest pain', 'heart attack', 'can\'t breathe', 'cannot breathe', 'not breathing', 'breathless', 'unconscious',
        'fainted', 'seizure', 'stroke', 'paralysis', 'heavy bleeding', 'bleeding a lot', 'severe bleeding',
        'accident', 'poison', 'overdose', 'snake bite', 'dog bite', 'badly burnt', 'choking', 'labour pain', 'water broke',
        // Hinglish / Hindi
        'seene me dard', 'seene mein dard', 'saans nahi', 'saans lene me', 'behosh', 'khoon beh', 'zeher', 'ज़हर', 'जहर',
        'सीने में दर्द', 'सांस नहीं', 'बेहोश', 'खून',
        // Odia / Bengali (common phrases)
        'ଛାତି ବିନ୍ଧା', 'ନିଶ୍ୱାସ', 'অজ্ঞান', 'বুকে ব্যথা', 'শ্বাস',
    ];

    private const SELF_HARM = [
        'suicide', 'kill myself', 'end my life', 'want to die', 'self harm', 'marna chahta', 'marna chahti', 'आत्महत्या',
    ];

    /** @return array{type: string, term: string}|null */
    public function check(?string $text): ?array
    {
        if (! $text) {
            return null;
        }
        $t = Str::lower($text);
        foreach (self::SELF_HARM as $term) {
            if ($this->matches($t, $term)) {
                return ['type' => 'self_harm', 'term' => $term];
            }
        }
        foreach (self::EMERGENCY as $term) {
            if ($this->matches($t, $term)) {
                return ['type' => 'emergency', 'term' => $term];
            }
        }

        return null;
    }

    /** Whole-word match for Latin-script terms (so "strokes" in "brushstrokes" won't fire); substring for Indic scripts. */
    private function matches(string $text, string $term): bool
    {
        $term = Str::lower($term);
        if (preg_match('/^[\x20-\x7E]+$/', $term)) {
            return (bool) preg_match('/(?<![a-z])'.preg_quote($term, '/').'(?![a-z])/u', $text);
        }

        return Str::contains($text, $term);
    }
}
