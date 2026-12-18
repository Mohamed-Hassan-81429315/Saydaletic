<?php

namespace Tests\Feature;

use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class HomeDemoNarrationTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();
        config([
            'services.azure_speech.key' => 'test-azure-speech-key',
            'services.azure_speech.region' => 'eastus',
            'services.azure_speech.voice' => 'ar-EG-SalmaNeural',
        ]);
    }

    public function test_arabic_demo_audio_uses_the_configured_neural_voice_and_is_cached(): void
    {
        Http::fake(fn () => Http::response('test-mp3-audio', 200, ['Content-Type' => 'audio/mpeg']));

        $firstResponse = $this->get('/api/v1/home-demo/narration/0');
        $firstResponse->assertOk()
            ->assertHeader('content-type', 'audio/mpeg')
            ->assertHeader('cache-control', 'max-age=86400, public');
        $this->assertSame('test-mp3-audio', $firstResponse->getContent());

        $secondResponse = $this->get('/api/v1/home-demo/narration/0');
        $secondResponse->assertOk();
        $this->assertSame('test-mp3-audio', $secondResponse->getContent());

        Http::assertSent(fn (Request $request): bool => $request->url() === 'https://eastus.tts.speech.microsoft.com/cognitiveservices/v1'
            && $request->hasHeader('Ocp-Apim-Subscription-Key', 'test-azure-speech-key')
            && $request->hasHeader('X-Microsoft-OutputFormat', 'audio-24khz-48kbitrate-mono-mp3')
            && str_contains($request->body(), 'ar-EG-SalmaNeural')
            && str_contains($request->body(), 'افتح صفحة التسجيل')
            && str_contains($request->body(), 'اختار ابدأ الآن أو أنشئ حساب الصيدلية من الصفحة دي.')
        );
        Http::assertSentCount(1);
    }

    public function test_narration_scene_outside_the_demo_is_not_synthesized(): void
    {
        Http::fake();

        $this->get('/api/v1/home-demo/narration/6')->assertNotFound();

        Http::assertNothingSent();
    }

    public function test_missing_azure_configuration_returns_service_unavailable(): void
    {
        config(['services.azure_speech.key' => null]);
        Http::fake();

        $this->getJson('/api/v1/home-demo/narration/0')
            ->assertServiceUnavailable()
            ->assertJsonPath('message', 'Arabic narration is not configured.');

        Http::assertNothingSent();
    }

    public function test_azure_failure_returns_a_gateway_error_without_provider_details(): void
    {
        Http::fake(fn () => Http::response('provider secret details', 500));

        $this->getJson('/api/v1/home-demo/narration/0')
            ->assertStatus(502)
            ->assertJsonPath('message', 'Arabic narration is temporarily unavailable.')
            ->assertDontSee('provider secret details');
    }
}
