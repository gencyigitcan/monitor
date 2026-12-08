# 05 — Ön Yüz Tasarımı ve UX Denetimi

## 1. Korunacak Güçlü Yönler (Marka Kimliği)
Pulse'un en ayırt edici özelliği, soğuk ve teknik terminal tarzı izleme araçlarının aksine **sıcak, sakin ve güven veren** bir görsel dile sahip olmasıdır:
- **Sıcak Krem Zemin:** `#FDFBF7` (`--color-bg-app`)
- **Mercan (Warm Coral) Ana Vurgu:** `#FF7E5F` (`--color-primary`)
- **Durum Renkleri:** Çevrimiçi (`#48BB78`), Yavaş (`#ECC94B`), Çevrimdışı (`#F56565`)
- **Mikro Etkileşimler:** Çalışan servisler için kalp atışı (`heartbeat`) animasyonu ve kart üzerinde yumuşak yükseliş (`hover`).

## 2. Mevcut Tasarım ve UX Sorunları

### CSS / Stil Altyapısı Kırıklığı
- `package.json` içinde Tailwind CSS bulunmamasına rağmen bileşenlerde çok sayıda Tailwind utility sınıfı kullanılmış (`max-w-4xl`, `mx-auto`, `min-h-screen`, `mb-8`, `p-8`, `w-full`, `justify-end`, `text-red-500`, `animate-spin`, `md:grid-cols-3` vb.).
- `Header.tsx` içindeki `.button-text` ve `StatusCard.tsx` içindeki `var(--color-text-secondary)` tanımsız.

### Eksik Temel Kullanıcı Akışları
1. **Silme ve Düzenleme Yok:** Admin panelinde monitör düzenleme (edit) formu yok ve silme (delete) butonu hiç render edilmiyor.
2. **Genel Sistem Durum Bandı Yok:** Ziyaretçi sayfayı açtığında üstte "Tüm Sistemler Çalışıyor / Kısmi Kesinti / Büyük Kesinti" özet bandı görmüyor.
3. **Uptime Yüzdesi ve Geçmiş Çubuğu Yok:** Sadece anlık latency sparkline'ı var; son 24 saat / 30 gün uptime yüzdesi (ör. `%99.98`) ve blok çubuk (uptime bars) görünümü yok.
4. **Bildirim / Uyarı Ayarları Arayüzü Yok:** Admin panelinde Resend e-posta alıcıları, uyarı eşiği (SSL kalan gün, ardışık hata sayısı) ve test e-postası gönderme alanı yok.
5. **Arama / Filtreleme Yok:** Çok sayıda monitör eklendiğinde duruma göre (`Operational`, `Degraded`, `Offline`) filtreleme veya arama yapılamıyor.

### Mobil Uyumluluk ve Erişilebilirlik (a11y)
- `AdminLayout` sabit `280px` yan menüye sahip; mobil ekranlarda taşma/daralma yaşanıyor (responsive drawer gerekli).
- `Hero` başlığı sabit `3.5rem`; mobilde `clamp(2rem, 5vw, 3.5rem)` olmalı.
- Modallar (`AddSiteModal`, `ConfirmModal`) `Escape` tuşuyla kapanmıyor, `role="dialog"` ve `aria-modal="true"` nitelikleri yok, arka plan tıklamasıyla kapanmıyor.
- Yalnızca ikon içeren butonlarda (`RefreshCw`, `X`, `Trash2`, `GripVertical`) `aria-label` eksik.
- Karanlık mod (Dark Mode) desteği yok.

## 3. v2.0 Ön Yüz Kararları
- **Stil Motoru:** **Tailwind CSS v4** kurulumu + mevcut sıcak renk token'larının (`--color-bg-app`, `--color-primary`, durum renkleri) CSS değişkenleri olarak korunması ve karanlık mod değişkenlerinin eklenmesi.
- **Bileşen Standardı:**
  - Tüm metinler `src/i18n/translations.ts` üzerinden gelmeli (sıfır hardcoded metin).
  - Sayfa üstünde **Overall Status Banner** + son kontrol zamanı + toplam monitör özeti.
  - Her monitör kartında: Durum rozeti, kalp atışı animasyonu, yanıt süresi, SSL geçerlilik + kalan gün, uptime yüzdesi, 20+ noktalı latency sparkline.
  - Admin panelinde: Mobil uyumlu yan menü, monitör ekleme/düzenleme/silme, sürükle-bırak sıralama, Resend bildirim ayarları ve "Test E-postası Gönder" butonu.
  - Erişilebilirlik: Klavye navigasyonu, `aria-label`, `role="dialog"`, yüksek kontrast (WCAG AA).
