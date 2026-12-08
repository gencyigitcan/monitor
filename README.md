# Pulse — Status Monitoring (v2.0.0)

**Pulse**, web sitelerinin, alt alan adlarının ve API uç noktalarının erişilebilirliğini, yanıt süresini ve SSL sertifika geçerliliğini sakin, sıcak ve güven veren bir arayüzle takip eden **Next.js 16 + TypeScript** durum izleme uygulamasıdır.

---

## v2.0.0 Öne Çıkan Özellikler

- **SSRF Korumalı Paralel İzleme Motoru:** HTTP isteği ve TLS sertifika kontrolü paralel çalışır; özel/yerel IP'ler (`127.0.0.1`, `169.254.169.254`, RFC1918, `::1` vb.) DNS çözümlemesi dahil engellenir, sertifika zinciri (`socket.authorized`) gerçekten doğrulanır.
- **Sunucu Taraflı Admin Kimlik Doğrulama:** `crypto.scrypt` şifre hashleme, `HMAC-SHA256` imzalı `HttpOnly` cookie oturumları, login rate-limiting ve Next.js 16 Proxy (`src/proxy.ts`) ile `/admin` koruması.
- **Resend Ücretsiz Plan Uyumlu Türkçe Uyarı Motoru:**
  - Ardışık 2 başarısızlıkta **detaylı Türkçe kesinti e-postası** (sadece hata kodu değil; **hatanın nedeni, olası teknik sebepler ve önerilen kontrol adımları**).
  - Toparlanma (`[DÜZELDİ]`) ve SSL sertifika bitiş uyarıları (`14g`, `7g`, `3g`, `1g`, süresi doldu).
  - 15 dakika cooldown ve günlük 90 e-posta yumuşak kota koruması (Resend ücretsiz 100/gün limitine güvenli uyum).
  - Admin panelinden tek tıkla **Test E-postası Gönderme**.
- **Modern & Erişilebilir Ön Yüz:** Sıcak Pulse kimliğini koruyan **Aydınlık / Karanlık Mod**, Genel Sistem Durum Bandı, arama/filtreleme, **Uptime % + 30'lu durum çubukları**, sürükle-bırak sıralama, monitör ekleme/düzenleme/silme, mobil uyumlu admin menüsü ve tam **TR / EN** dil desteği.
- **Modüler Agents Mimarisi & CI/CD:** Kök [`AGENTS.md`](AGENTS.md) ve [`docs/agents/`](docs/agents/) klasörü altında 9 modüler doküman, `pnpm` standardizasyonu, Vitest birim testleri ve GitHub Actions CI/CD hattı.

---

## Teknoloji Yığını

- **Framework:** Next.js 16 (App Router, Turbopack, React Compiler) & React 19
- **Dil & Doğrulama:** TypeScript (`strict`), Zod
- **Paket Yöneticisi:** `pnpm` (`10.x`)
- **E-posta:** Resend SDK (Ücretsiz Plan)
- **Test & CI:** Vitest, ESLint, GitHub Actions

---

## Hızlı Başlangıç (`pnpm`)

```bash
# 1. Bağımlılıkları kur
pnpm install

# 2. Ortam değişkenlerini kopyala ve düzenle
cp .env.example .env.local

# 3. Geliştirme sunucusunu başlat
pnpm dev
```

Uygulama [http://localhost:3000](http://localhost:3000) adresinde açılır.

### Doğrulama Komutları

```bash
pnpm typecheck   # TypeScript kontrolü
pnpm lint        # ESLint kontrolü
pnpm test        # Vitest birim testleri
pnpm build       # Üretim derlemesi
```

---

## Ortam Değişkenleri (`.env.example`)

| Değişken | Zorunlu | Açıklama |
|---|---|---|
| `RESEND_API_KEY` | Bildirim için | Resend API anahtarı (sunucu taraflı) |
| `RESEND_FROM_EMAIL` | Opsiyonel | Gönderici adresi (varsayılan: `Pulse Monitor <onboarding@resend.dev>`) |
| `ALERT_DEFAULT_TO_EMAIL` | Bildirim için | Kesinti ve SSL uyarılarının gideceği varsayılan e-posta |
| `AUTH_SECRET` | Üretimde zorunlu | İmzalı oturum cookie anahtarı (`openssl rand -base64 32`) |
| `ADMIN_EMAIL` | Üretimde önerilen | Admin giriş e-postası |
| `ADMIN_PASSWORD_HASH` | Üretimde önerilen | `scrypt` hashli admin şifresi (yoksa ilk kurulum ekranı açılır) |

---

## Agents Dokümantasyon Mimarisi

Bu depoda çalışan tüm geliştiriciler ve AI ajanları için modüler dokümantasyon giriş noktası [`AGENTS.md`](AGENTS.md) dosyasıdır. Tüm mimari, güvenlik, Resend, tasarım ve CI/CD kuralları [`docs/agents/`](docs/agents/) altında ayrı dosyalarda tutulur.
