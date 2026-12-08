import { diagnoseCheckFailure } from './diagnostics';

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

export interface DownEmailParams {
  monitorName: string;
  domain: string;
  statusCode?: number;
  responseTime?: number;
  errorCode?: string;
  errorDetail?: string;
  sslDaysRemaining?: number;
  detectedAt?: Date;
}

export interface RecoveredEmailParams {
  monitorName: string;
  domain: string;
  statusCode?: number;
  responseTime?: number;
  detectedAt?: Date;
}

export interface SslExpiringEmailParams {
  monitorName: string;
  domain: string;
  daysRemaining: number;
  expiryDate?: string;
  authorized?: boolean;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTurkishDate(date = new Date()): string {
  return new Intl.DateTimeFormat('tr-TR', {
    dateStyle: 'long',
    timeStyle: 'medium',
    timeZone: 'Europe/Istanbul',
  }).format(date);
}

function wrapLayout(accentColor: string, badgeText: string, title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="tr">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background-color:#FDFBF7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2D3748;">
  <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
    <div style="background:${accentColor};padding:20px 24px;color:#FFFFFF;">
      <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;opacity:0.9;">
        Pulse İzleme • ${escapeHtml(badgeText)}
      </div>
      <h1 style="margin:8px 0 0;font-size:20px;line-height:1.3;">${escapeHtml(title)}</h1>
    </div>
    <div style="padding:24px;line-height:1.6;font-size:14px;">
      ${bodyHtml}
    </div>
    <div style="padding:16px 24px;background:#F7FAFC;border-top:1px solid #E2E8F0;font-size:12px;color:#718096;">
      Bu e-posta Pulse Durum İzleme (v2.0) tarafından Resend üzerinden otomatik olarak gönderilmiştir.
    </div>
  </div>
</body>
</html>`;
}

export function buildDownEmail(params: DownEmailParams): EmailContent {
  const diagnostic = diagnoseCheckFailure({
    statusCode: params.statusCode,
    errorCode: params.errorCode,
    errorDetail: params.errorDetail,
    responseTime: params.responseTime,
  });

  const when = formatTurkishDate(params.detectedAt);
  const subject = `[KESİNTİ] ${params.monitorName} erişilemiyor — ${diagnostic.title}`;

  const reasonsHtml = diagnostic.possibleReasons
    .map((r) => `<li style="margin-bottom:6px;">${escapeHtml(r)}</li>`)
    .join('');

  const actionsHtml = diagnostic.recommendedActions
    .map((a) => `<li style="margin-bottom:6px;">${escapeHtml(a)}</li>`)
    .join('');

  const bodyHtml = `
    <p style="margin:0 0 16px;">
      <strong>${escapeHtml(params.monitorName)}</strong> (<a href="https://${escapeHtml(params.domain.replace(/^https?:\/\//i, ''))}" style="color:#FF7E5F;">${escapeHtml(params.domain)}</a>)
      ardışık 2 kontrolde başarısız oldu ve <strong>çevrimdışı</strong> olarak işaretlendi.
    </p>

    <div style="background:#FFF5F5;border-left:4px solid #F56565;padding:14px 16px;border-radius:6px;margin-bottom:20px;">
      <div style="font-weight:700;color:#C53030;margin-bottom:4px;">Hatanın Nedeni: ${escapeHtml(diagnostic.title)}</div>
      <div style="color:#2D3748;">${escapeHtml(diagnostic.summary)}</div>
    </div>

    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:13px;">
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #E2E8F0;color:#718096;width:40%;">Tespit Zamanı</td>
        <td style="padding:8px 0;border-bottom:1px solid #E2E8F0;font-weight:600;">${escapeHtml(when)}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #E2E8F0;color:#718096;">HTTP Durum Kodu</td>
        <td style="padding:8px 0;border-bottom:1px solid #E2E8F0;font-weight:600;">${params.statusCode ? `HTTP ${params.statusCode}` : 'Yanıt Alınamadı (0)'}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #E2E8F0;color:#718096;">Yanıt Süresi</td>
        <td style="padding:8px 0;border-bottom:1px solid #E2E8F0;font-weight:600;">${params.responseTime ?? 0} ms</td>
      </tr>
      ${params.errorDetail ? `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #E2E8F0;color:#718096;">Teknik Hata Mesajı</td>
        <td style="padding:8px 0;border-bottom:1px solid #E2E8F0;font-family:monospace;font-size:12px;">${escapeHtml(params.errorDetail)}</td>
      </tr>` : ''}
    </table>

    <h3 style="margin:0 0 8px;font-size:15px;color:#2D3748;">Olası Teknik Nedenler</h3>
    <ul style="margin:0 0 18px;padding-left:20px;color:#4A5568;">${reasonsHtml}</ul>

    <h3 style="margin:0 0 8px;font-size:15px;color:#2D3748;">Önerilen Kontrol Adımları</h3>
    <ul style="margin:0;padding-left:20px;color:#4A5568;">${actionsHtml}</ul>
  `;

  const html = wrapLayout('#E53E3E', 'KESİNTİ BİLDİRİMİ', `${params.monitorName} Erişilemiyor`, bodyHtml);

  const text = [
    `[KESİNTİ] ${params.monitorName} (${params.domain}) erişilemiyor`,
    ``,
    `Hatanın Nedeni: ${diagnostic.title}`,
    `${diagnostic.summary}`,
    ``,
    `Tespit Zamanı: ${when}`,
    `HTTP Durum Kodu: ${params.statusCode || 'Yanıt Alınamadı (0)'}`,
    `Yanıt Süresi: ${params.responseTime ?? 0} ms`,
    params.errorDetail ? `Teknik Detay: ${params.errorDetail}` : '',
    ``,
    `Olası Teknik Nedenler:`,
    ...diagnostic.possibleReasons.map((r) => `- ${r}`),
    ``,
    `Önerilen Kontrol Adımları:`,
    ...diagnostic.recommendedActions.map((a) => `- ${a}`),
  ]
    .filter(Boolean)
    .join('\n');

  return { subject, html, text };
}

export function buildRecoveredEmail(params: RecoveredEmailParams): EmailContent {
  const when = formatTurkishDate(params.detectedAt);
  const subject = `[DÜZELDİ] ${params.monitorName} tekrar çevrimiçi`;

  const bodyHtml = `
    <p style="margin:0 0 16px;">
      <strong>${escapeHtml(params.monitorName)}</strong> (${escapeHtml(params.domain)}) kesinti sonrasında yeniden erişilebilir duruma geçti.
    </p>
    <div style="background:#F0FFF4;border-left:4px solid #48BB78;padding:14px 16px;border-radius:6px;margin-bottom:20px;">
      <div style="font-weight:700;color:#2F855A;">Servis Normal Çalışıyor</div>
      <div style="color:#2D3748;">HTTP ${params.statusCode ?? 200} yanıtı ${params.responseTime ?? 0} ms içinde başarıyla alındı.</div>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:13px;">
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #E2E8F0;color:#718096;width:40%;">Toparlanma Zamanı</td>
        <td style="padding:8px 0;border-bottom:1px solid #E2E8F0;font-weight:600;">${escapeHtml(when)}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #E2E8F0;color:#718096;">Güncel Yanıt Süresi</td>
        <td style="padding:8px 0;border-bottom:1px solid #E2E8F0;font-weight:600;">${params.responseTime ?? 0} ms</td>
      </tr>
    </table>
  `;

  const html = wrapLayout('#38A169', 'TOPARLANMA BİLDİRİMİ', `${params.monitorName} Tekrar Çevrimiçi`, bodyHtml);
  const text = [
    `[DÜZELDİ] ${params.monitorName} (${params.domain}) tekrar çevrimiçi`,
    `Toparlanma Zamanı: ${when}`,
    `HTTP Durum Kodu: ${params.statusCode ?? 200}`,
    `Güncel Yanıt Süresi: ${params.responseTime ?? 0} ms`,
  ].join('\n');

  return { subject, html, text };
}

export function buildSslExpiringEmail(params: SslExpiringEmailParams): EmailContent {
  const isExpired = params.daysRemaining < 0;
  const subject = isExpired
    ? `[SSL SÜRESİ DOLDU] ${params.monitorName} sertifikası geçersiz`
    : `[SSL UYARISI] ${params.monitorName} sertifikasının bitmesine ${params.daysRemaining} gün kaldı`;

  const expiryText = params.expiryDate
    ? formatTurkishDate(new Date(params.expiryDate))
    : 'Bilinmiyor';

  const bodyHtml = `
    <p style="margin:0 0 16px;">
      <strong>${escapeHtml(params.monitorName)}</strong> (${escapeHtml(params.domain)}) için SSL/TLS sertifikası kritik eşiğe ulaştı.
    </p>
    <div style="background:#FFFFF0;border-left:4px solid #ECC94B;padding:14px 16px;border-radius:6px;margin-bottom:20px;">
      <div style="font-weight:700;color:#975A16;">
        ${isExpired ? 'Sertifika Süresi Dolmuş!' : `Kalan Süre: ${params.daysRemaining} gün`}
      </div>
      <div style="color:#2D3748;">
        Sertifika yenilenmezse ziyaretçiler tarayıcılarında "Bağlantınız gizli değil" güvenlik uyarısı görecektir.
      </div>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:13px;">
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #E2E8F0;color:#718096;width:40%;">Bitiş Tarihi</td>
        <td style="padding:8px 0;border-bottom:1px solid #E2E8F0;font-weight:600;">${escapeHtml(expiryText)}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #E2E8F0;color:#718096;">Sertifika Zinciri</td>
        <td style="padding:8px 0;border-bottom:1px solid #E2E8F0;font-weight:600;">${params.authorized === false ? 'Doğrulanamadı (Güvensiz / Self-signed)' : 'Doğrulandı'}</td>
      </tr>
    </table>
  `;

  const html = wrapLayout(
    isExpired ? '#E53E3E' : '#D69E2E',
    'SSL SERTİFİKA UYARISI',
    isExpired ? `${params.monitorName} SSL Süresi Doldu` : `${params.monitorName} SSL Yenileme Uyarısı`,
    bodyHtml,
  );

  const text = [
    subject,
    `Alan Adı: ${params.domain}`,
    `Kalan Gün: ${params.daysRemaining}`,
    `Bitiş Tarihi: ${expiryText}`,
    `Öneri: Sertifikanızı (örn. Let's Encrypt / hosting paneli üzerinden) en kısa sürede yenileyin.`,
  ].join('\n');

  return { subject, html, text };
}

export function buildTestEmail(recipient: string): EmailContent {
  const when = formatTurkishDate();
  const subject = '[TEST] Pulse Durum İzleme — Resend Bildirim Testi Başarılı';

  const bodyHtml = `
    <p style="margin:0 0 16px;">
      Merhaba, bu e-posta <strong>Pulse v2.0</strong> yönetici panelinden gönderilen bir test bildirimidir.
    </p>
    <div style="background:#F0FFF4;border-left:4px solid #48BB78;padding:14px 16px;border-radius:6px;margin-bottom:16px;">
      <div style="font-weight:700;color:#2F855A;">Resend Bağlantısı Aktif</div>
      <div style="color:#2D3748;">
        Servis kesintisi, toparlanma ve SSL sertifika uyarıları detaylı Türkçe hata analiziyle bu adrese (${escapeHtml(recipient)}) gönderilecektir.
      </div>
    </div>
    <p style="margin:0;font-size:13px;color:#718096;">Gönderim Zamanı: ${escapeHtml(when)}</p>
  `;

  const html = wrapLayout('#FF7E5F', 'TEST BİLDİRİMİ', 'Resend E-posta Kurulumu Başarılı', bodyHtml);
  const text = `Pulse v2.0 Resend test e-postası başarılı (${when}). Alıcı: ${recipient}`;

  return { subject, html, text };
}
