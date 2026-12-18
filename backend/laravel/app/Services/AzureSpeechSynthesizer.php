<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class AzureSpeechSynthesizer
{
    private const LOCALE = 'ar-EG';

    private const OUTPUT_FORMAT = 'audio-24khz-48kbitrate-mono-mp3';

    public function isConfigured(): bool
    {
        $region = config('services.azure_speech.region');

        return is_string(config('services.azure_speech.key'))
            && trim(config('services.azure_speech.key')) !== ''
            && is_string($region)
            && preg_match('/^[a-z0-9-]+$/i', $region) === 1
            && is_string(config('services.azure_speech.voice'))
            && trim(config('services.azure_speech.voice')) !== '';
    }

    public function synthesize(string $text): string
    {
        $key = config('services.azure_speech.key');
        $region = config('services.azure_speech.region');
        $voice = config('services.azure_speech.voice');
        if (! $this->isConfigured()) {
            throw new RuntimeException('Azure Speech is not configured.');
        }

        $cacheKey = 'azure-speech:home-demo:'.hash(
            'sha256',
            implode("\0", [$region, $voice, self::OUTPUT_FORMAT, $text]),
        );

        return Cache::rememberForever($cacheKey, function () use ($key, $region, $voice, $text): string {
            $ssml = sprintf(
                '<speak version="1.0" xml:lang="%s"><voice name="%s">%s</voice></speak>',
                htmlspecialchars(self::LOCALE, ENT_QUOTES | ENT_XML1, 'UTF-8'),
                htmlspecialchars($voice, ENT_QUOTES | ENT_XML1, 'UTF-8'),
                htmlspecialchars($text, ENT_QUOTES | ENT_XML1, 'UTF-8'),
            );
            $response = Http::connectTimeout(5)
                ->timeout(30)
                ->withHeaders([
                    'Ocp-Apim-Subscription-Key' => $key,
                    'X-Microsoft-OutputFormat' => self::OUTPUT_FORMAT,
                ])
                ->withBody($ssml, 'application/ssml+xml')
                ->post("https://{$region}.tts.speech.microsoft.com/cognitiveservices/v1")
                ->throw();

            $audio = $response->body();
            $contentType = strtolower($response->header('Content-Type') ?? '');
            if ($audio === '' || ! str_starts_with($contentType, 'audio/')) {
                throw new RuntimeException('Azure Speech did not return a valid audio response.');
            }

            return $audio;
        });
    }
}
