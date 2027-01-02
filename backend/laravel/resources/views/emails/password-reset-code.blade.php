<!doctype html>
<html lang="{{ $locale }}" dir="{{ $direction }}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>{{ $copy['subject'] }}</title>
  <style>
    @media screen and (max-width: 620px) {
      .email-shell { padding: 18px 10px !important; }
      .email-card { padding: 26px 20px !important; }
      .email-title { font-size: 24px !important; }
      .email-code { font-size: 27px !important; letter-spacing: 7px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#f5fbf9;color:#16365f;font-family:Arial,Tahoma,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
    {{ $copy['preheader'] }}
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;background-color:#f5fbf9;">
    <tr>
      <td class="email-shell" align="center" style="padding:36px 16px;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;">
          <tr>
            <td style="padding:0 4px 18px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td width="46" height="46" align="center" valign="middle" style="width:46px;height:46px;border-radius:14px;background-color:#0b2f6b;color:#ffffff;font-size:23px;font-weight:800;line-height:46px;">P</td>
                  <td style="padding:0 12px;text-align:{{ $direction === 'rtl' ? 'right' : 'left' }};" dir="{{ $direction }}">
                    <div style="color:#0b2f6b;font-size:18px;font-weight:800;letter-spacing:-.4px;line-height:1.2;">{{ $locale === 'ar' ? 'فارمورا' : 'Pharmora' }}</div>
                    <div style="padding-top:4px;color:#718589;font-size:11px;line-height:1.4;">{{ $copy['tagline'] }}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="email-card" dir="{{ $direction }}" style="padding:36px 38px;border:1px solid #e5eeeb;border-radius:18px;background-color:#ffffff;text-align:{{ $direction === 'rtl' ? 'right' : 'left' }};box-shadow:0 18px 48px rgba(11,47,107,.08);">
              <p style="margin:0 0 12px;color:#079bd0;font-size:10px;font-weight:800;letter-spacing:1.2px;line-height:1.5;">{{ $copy['eyebrow'] }}</p>
              <h1 class="email-title" style="margin:0;color:#16365f;font-size:28px;font-weight:750;letter-spacing:-.7px;line-height:1.25;">{{ $copy['heading'] }}</h1>
              <p style="margin:14px 0 24px;color:#526b73;font-size:15px;line-height:1.75;">{{ $copy['intro'] }}</p>

              <p style="margin:0 0 9px;color:#526b73;font-size:12px;font-weight:700;line-height:1.5;">{{ $copy['code_label'] }}</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;border:1px solid #d7eee8;border-radius:12px;background-color:#f2faf7;">
                <tr>
                  <td class="email-code" align="center" dir="ltr" style="padding:19px 12px;color:#0b2f6b;font-family:Arial,Tahoma,sans-serif;font-size:32px;font-weight:800;letter-spacing:9px;line-height:1.35;font-variant-numeric:tabular-nums;">{{ $code }}</td>
                </tr>
              </table>
              <p style="margin:12px 0 0;color:#718589;font-size:12px;line-height:1.65;">{{ $copy['expires'] }}</p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;margin-top:24px;border-radius:10px;background-color:#f5f8fc;">
                <tr>
                  <td style="padding:14px 16px;text-align:{{ $direction === 'rtl' ? 'right' : 'left' }};">
                    <p style="margin:0 0 5px;color:#16365f;font-size:12px;font-weight:750;line-height:1.5;">{{ $copy['security_title'] }}</p>
                    <p style="margin:0;color:#526b73;font-size:12px;line-height:1.65;">{{ $copy['security_text'] }}</p>
                  </td>
                </tr>
              </table>

              <p style="margin:20px 0 0;color:#718589;font-size:12px;line-height:1.7;">{{ $copy['not_requested'] }}</p>
            </td>
          </tr>
          <tr>
            <td dir="{{ $direction }}" style="padding:20px 8px 0;text-align:center;">
              <p style="margin:0;color:#718589;font-size:11px;line-height:1.6;">{{ $copy['tagline'] }}</p>
              <p style="margin:6px 0 0;color:#9aabad;font-size:10px;line-height:1.5;">{{ $locale === 'ar' ? 'هذه رسالة آلية لمساعدتك في الحفاظ على أمان حسابك.' : 'This is an automated message to help keep your account secure.' }}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
