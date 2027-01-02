<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class PasswordResetCodeMail extends Mailable
{
    use Queueable, SerializesModels;

    private const COPY = [
        'en' => [
            'subject' => 'Your Pharmora account recovery code',
            'preheader' => 'A secure, one-time code to reset your password.',
            'eyebrow' => 'ACCOUNT SECURITY',
            'heading' => 'Reset your password',
            'intro' => 'Use this one-time code to choose a new password for your Pharmora account.',
            'code_label' => 'Your verification code',
            'expires' => 'This code expires in 10 minutes and can be used once.',
            'not_requested' => 'If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.',
            'security_title' => 'A quick security note',
            'security_text' => 'Pharmora support will never ask you to share your verification code.',
            'tagline' => 'Smarter pharmacy management',
        ],
        'ar' => [
            'subject' => 'رمز استعادة حسابك في فارمورا',
            'preheader' => 'رمز آمن لمرة واحدة لإعادة تعيين كلمة المرور.',
            'eyebrow' => 'أمان الحساب',
            'heading' => 'إعادة تعيين كلمة المرور',
            'intro' => 'استخدم الرمز التالي لمرة واحدة لاختيار كلمة مرور جديدة لحسابك في فارمورا.',
            'code_label' => 'رمز التحقق',
            'expires' => 'تنتهي صلاحية الرمز خلال ١٠ دقائق، ويمكن استخدامه مرة واحدة فقط.',
            'not_requested' => 'إذا لم تطلب إعادة تعيين كلمة المرور، يمكنك تجاهل هذه الرسالة بأمان. ستظل كلمة مرورك كما هي.',
            'security_title' => 'تنبيه أمني',
            'security_text' => 'لن يطلب منك فريق دعم فارمورا مشاركة رمز التحقق.',
            'tagline' => 'إدارة أذكى للصيدليات',
        ],
    ];

    public readonly string $emailLocale;

    public function __construct(public readonly string $code, string $locale = 'en')
    {
        $this->emailLocale = strtolower($locale) === 'ar' ? 'ar' : 'en';
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: self::COPY[$this->emailLocale]['subject']);
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.password-reset-code',
            with: [
                'copy' => self::COPY[$this->emailLocale],
                'locale' => $this->emailLocale,
                'direction' => $this->emailLocale === 'ar' ? 'rtl' : 'ltr',
            ],
        );
    }
}
