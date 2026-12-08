# 06 — Resend E-posta Bildirim Mimarisi (Ücretsiz Plan Odaklı)

## Neden Resend?
Uygulama canlıda **Resend** ile çalışmaktadır ve ücretsiz plan (Free Tier) maliyetsiz olduğu için v2.0'da da **tek e-posta sağlayıcısı olarak Resend** kullanılmaya devam edilecektir.

### Resend Ücretsiz Plan Limitleri (Tasarım Kısıtları)
- **Günlük Limit:** 100 e-posta / gün
- **Aylık Limit:** 3.000 e-posta / ay
- **Hız Limiti:** 2 istek / saniye (API rate limit)
- **Gönderici Adresi:** Doğrulanmış alan adı (`alerts@yourdomain.com`) veya geliştirme/test aşamasında `onboarding@resend.dev`.

## Kota Koruma ve Yanlış Pozitif Önleme Kuralları

Ücretsiz plan kotasını boşa harcamamak ve gereksiz e-posta fırtınasını (alert fatigue) önlemek için aşağıdaki kurallar **zorunludur**:

1. **Ardışık Hata Doğrulaması (Confirmation Retries):**
   - Tek bir anlık ağ takılmasında e-posta gönderilmez.
   - Bir monitör ancak **ardışık 2 başarısız kontrol** (`consecutiveFailures >= 2`) sonrasında `offline` kabul edilir ve kesinti e-postası tetiklenir.
2. **Yalnızca Durum Geçişinde Bildirim (State-Transition Only):**
   - `online -> offline`: **Kesinti (Down) e-postası** gönderilir (yeni `incident` açılır).
   - `offline -> online`: **Düzeldi (Recovery) e-postası** gönderilir (açık `incident` kapatılır ve toplam kesinti süresi e-postada yer alır).
   - Servis zaten `offline` iken her cron döngüsünde tekrar e-posta **gönderilmez**.
3. **Cooldown (Bekleme Süresi) & Tekilleştirme:**
   - Aynı monitör ve aynı olay tipi (`down` / `recovery`) için minimum **15 dakika cooldown** uygulanır (`alert_logs` tablosundan kontrol edilir).
   - SSL sertifika süresi uyarıları yalnızca eşik geçildiğinde ve **14 gün**, **7 gün**, **3 gün**, **1 gün** kala (her eşik için en fazla 1 kez) gönderilir.
4. **Günlük Kota Koruması (Soft Budget Guard):**
   - `alert_logs` üzerinden son 24 saatte gönderilen e-posta sayısı takip edilir.
   - Günlük gönderim **90 e-postaya** ulaştığında yalnızca kritik `down` uyarıları gönderilir; düşük öncelikli (`ssl_expiring`, `degraded`) uyarılar ertelenir.

## Ortam Değişkenleri (`.env.example`)
```env
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxxx
RESEND_FROM_EMAIL="Pulse Monitor <alerts@yourdomain.com>"
ALERT_DEFAULT_TO_EMAIL="admin@yourdomain.com"
```
> **Güvenlik:** Bu değişkenler yalnızca sunucu tarafında (`src/lib/alerts/resend.ts`) okunur; asla `NEXT_PUBLIC_` öneki almaz.

## E-posta Şablonları (TR & EN Destekli)
- **Kesinti Bildirimi (`[DOWN] <Monitor Adı> erişilemiyor`):** Hedef URL, HTTP durum kodu / hata mesajı, kesinti başlangıç zamanı, durum sayfası bağlantısı.
- **Toparlanma Bildirimi (`[RECOVERED] <Monitor Adı> tekrar çevrimiçi`):** Toplam kesinti süresi, güncel yanıt süresi (ms), durum sayfası bağlantısı.
- **SSL Uyarı Bildirimi (`[SSL] <Monitor Adı> sertifikasının bitmesine X gün kaldı`):** Alan adı, sertifika bitiş tarihi, kalan gün.
- **Test E-postası:** Admin panelinden tek tıkla Resend yapılandırmasını doğrulamak için (rate-limited).
