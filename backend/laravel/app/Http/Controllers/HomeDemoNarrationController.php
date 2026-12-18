<?php

namespace App\Http\Controllers;

use App\Services\AzureSpeechSynthesizer;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Log;

class HomeDemoNarrationController extends Controller
{
    private const SCENES = [
        ['افتح صفحة التسجيل', 'اختار ابدأ الآن أو أنشئ حساب الصيدلية من الصفحة دي.'],
        ['اكتب بياناتك', 'اكتب اسمك واسم الصيدلية والبريد الإلكتروني ورقم الموبايل.'],
        ['ابعت طلب التسجيل', 'ابعت النموذج. هتظهر لك رسالة إن الصيدلية بانتظار المراجعة.'],
        ['افتح صفحة الدخول', 'بعد الموافقة على الحساب، ارجع سجّل الدخول بالبريد الإلكتروني أو رقم الموبايل وكلمة المرور.'],
        ['لوحة الصيدلية جاهزة', 'تابع المبيعات ونواقص المخزون ومواعيد الصلاحية من مكان واحد.'],
        ['شكرًا لوقتكم!', 'جرّب موقعنا لإدارة صيدليتك بأمان وسهولة أكبر.', 'مع Pharmora'],
    ];

    public function __invoke(string $scene, AzureSpeechSynthesizer $synthesizer): Response|JsonResponse
    {
        $sceneIndex = (int) $scene;
        if (! array_key_exists($sceneIndex, self::SCENES)) {
            return response()->json(['message' => 'The requested narration scene was not found.'], 404);
        }

        if (! $synthesizer->isConfigured()) {
            return response()->json(['message' => 'Arabic narration is not configured.'], 503);
        }

        $text = implode('. ', array_merge(...array_slice(self::SCENES, $sceneIndex)));

        try {
            $audio = $synthesizer->synthesize($text);
        } catch (ConnectionException|RequestException $exception) {
            Log::error('Azure home demo narration request failed.', [
                'upstream_status' => $exception instanceof RequestException
                    ? $exception->response->status()
                    : null,
            ]);

            return response()->json(['message' => 'Arabic narration is temporarily unavailable.'], 502);
        }

        return response($audio, 200, [
            'Content-Type' => 'audio/mpeg',
            'Cache-Control' => 'public, max-age=86400',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
