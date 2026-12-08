# 04 — Güvenlik Denetimi ve v2.0 Güvenlik Kuralları

## 1. Mevcut Güvenlik Açıkları

### [KRİTİK-1] SSRF (Server-Side Request Forgery) — `src/app/actions.ts`
- **Sorun:** `checkSiteStatus(url)` herkese açık bir Next.js Server Action (`'use server'`). Hiçbir kimlik doğrulama, hız sınırlama (rate limit) veya hedef doğrulama olmadan sunucudan herhangi bir URL'ye `fetch()` ve port 443'e raw `tls.connect()` isteği atıyor.
- **Risk:** Saldırgan, sunucu ağı üzerinden iç servisleri (`http://127.0.0.1:...`, `http://localhost:...`), bulut metadata uç noktalarını (`http://169.254.169.254/latest/meta-data/`) veya özel ağ aralıklarını (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `fc00::/7`, `::1`) tarayabilir.
- **v2.0 Çözümü:**
  1. İzleme kontrollerini yalnızca veritabanında kayıtlı (admin onaylı) monitörler için çalıştır; rastgele URL kabul eden public Server Action'ı kaldır.
  2. Monitör eklerken ve her kontrol öncesi **SSRF Guard** uygula:
     - Yalnızca `http:` ve `https:` protokollerine izin ver.
     - DNS çözümlemesi (`dns.lookup`) sonrası dönen tüm IPv4/IPv6 adreslerinin loopback, link-local, multicast, carrier-grade NAT ve RFC1918 özel aralıklarında olmadığını doğrula.
     - `redirect: 'manual'` kullanarak yönlendirmelerde (301/302) yeni hedefi tekrar SSRF kontrolünden geçir (veya maksimum 2 güvenli yönlendirmeyle sınırla).

### [KRİTİK-2] İstemci Taraflı Kimlik Doğrulama Atlatma — `src/context/AuthContext.tsx` & `src/app/admin/layout.tsx`
- **Sorun:**
  - Şifre `btoa(password)` ile sadece Base64'e çevrilip `localStorage`'a (`pulse_admin_hash`) yazılıyor.
  - Oturum kontrolü `localStorage.getItem('pulse_session') === 'active'` ile yapılıyor. Herhangi bir kullanıcı tarayıcı konsolundan tek satır kodla admin yetkisi alabilir.
  - `AdminLayout` önce tüm admin arayüzünü render edip sonra `useEffect` ile `/login`'e yönlendiriyor.
  - Ölü `LoginModal.tsx` dosyasında sabit `admin` şifresi duruyor.
- **v2.0 Çözümü:**
  1. Şifreleri sunucu tarafında `crypto.scrypt` (veya `argon2`/`bcrypt`) + benzersiz salt ile hashle ve `timingSafeEqual` ile doğrula.
  2. Oturumu `HttpOnly`, `Secure`, `SameSite=Lax` imzalı cookie (JWT / session token) üzerinden yönet.
  3. `/admin/**` rotalarını Next.js `middleware.ts` ve Server Component düzeyinde koru; tüm yazma (POST/PATCH/DELETE) API uç noktalarında oturumu sunucu tarafında doğrula.
  4. `LoginModal.tsx` ölü dosyasını tamamen sil.

### [YÜKSEK-3] Hatalı TLS / SSL Doğrulaması — `src/app/actions.ts:19-40`
- **Sorun:** `tls.connect({ rejectUnauthorized: false })` kullanıldığı için kendinden imzalı (self-signed), güvenilmeyen veya hostname uyuşmayan sertifikalar bile yalnızca `valid_to > now` ise `valid: true` olarak gösteriliyor.
- **v2.0 Çözümü:** `socket.authorized` ve `socket.authorizationError` değerlerini kontrol et; sertifikanın hem geçerlilik tarihini (`daysRemaining`) hem de zincir güvenilirliğini (`authorized`) ayrı ayrı raporla.

### [ORTA-4] Eksik HTTP Güvenlik Başlıkları, Rate Limiting ve Girdi Doğrulama
- **Sorun:** `next.config.ts` içinde güvenlik başlıkları yok; giriş ve kontrol uç noktalarında rate limiting yok; `LandingSections.tsx:61` bağlantısında `rel="noopener noreferrer"` eksik.
- **v2.0 Çözümü:**
  - `next.config.ts` içinde `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` ve uygun `Content-Security-Policy` başlıkları tanımla.
  - Login ve manuel kontrol uç noktalarına rate limiting ekle.
  - Tüm kullanıcı girdilerini `zod` şemaları ile doğrula.
  - Cron uç noktasını (`GET /api/cron/check`) `Authorization: Bearer ${CRON_SECRET}` başlığı ile koru.

## 2. Ajanlar İçin Değiştirilemez Güvenlik Kuralları
- Asla `localStorage` içinde şifre, hash, API anahtarı veya yetki bayrağı saklama.
- Asla `RESEND_API_KEY`, `AUTH_SECRET`, `CRON_SECRET`, `DATABASE_URL` gibi gizli değerleri `NEXT_PUBLIC_` önekiyle tanımlama veya istemci bileşenine geçirme.
- Asla doğrulanmamış kullanıcı URL'sine sunucu tarafından doğrudan `fetch()` veya `tls.connect()` yapma.
- Tüm dış `target="_blank"` bağlantılarında `rel="noopener noreferrer"` kullan.
