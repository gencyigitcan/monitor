# 02 — Mimari Analiz (v1 Mevcut Durum & v2 Hedef Mimari)

## 1. Mevcut Mimari (v1 / `0.1.0`)

### Teknoloji Yığını
- **Framework:** Next.js `16.1.1` (App Router, `reactCompiler: true`)
- **UI:** React `19.2.3`, `lucide-react`, `@dnd-kit/core`, `@dnd-kit/sortable`
- **Stil:** `src/app/globals.css` içinde elle yazılmış CSS değişkenleri ve sınırlı utility sınıfları (Tailwind kurulu değil)
- **Durum Yönetimi:** React Context (`AuthContext`, `LanguageContext`, `SiteContext`, `ToastProvider`)
- **Veri Deposu:** Tarayıcı `localStorage` (`pulse_sites`, `pulse_admin_hash`, `pulse_admin_email`, `pulse_session`, `pulse_locale`)
- **Sunucu Kodu:** Tek dosya — `src/app/actions.ts` (`checkSiteStatus`)

### Mevcut Mimari Sorunları
1. **İstemciye Bağımlı İzleme (`src/context/SiteContext.tsx`):**
   - Her açık tarayıcı sekmesi 5 saniyede bir tüm siteler için `checkSiteStatus` Server Action'ını tetikliyor.
   - `useEffect` bağımlılık dizisinde `sites` bulunduğu için her güncellemede `setInterval` sıfırlanıyor ve `setTimeout` çağrıları temizlenmeden birikiyor.
   - Tarayıcı kapalıyken hiçbir kontrol çalışmıyor; dolayısıyla gerçek 7/24 uptime ve Resend e-posta uyarısı mümkün değil.
2. **Veri Paylaşımı Yok:**
   - Admin panelinde eklenen monitörler sadece admin'in tarayıcısında saklanıyor. Herkese açık sayfayı açan bir ziyaretçi yalnızca `INITIAL_SITES` (`pulse.io`, `api.pulse.io`) sabit verisini görüyor.
3. **Hatalı Yanıt Süresi Ölçümü (`src/app/actions.ts`):**
   - `const start = Date.now()` SSL kontrolünden önce başlıyor; `getSSLExpiry()` ve `fetch()` ardışık (`await`) çalıştığı için HTTP gecikmesine TLS el sıkışma süresi de ekleniyor.
4. **Tek Dosyada Dağınık Sorumluluklar:**
   - Tip tanımları (`SiteData`) bir UI bileşeninin (`src/components/StatusCard.tsx`) içinde tanımlı. Domain katmanı (`src/lib/` veya `src/server/`) mevcut değil.

---

## 2. Hedef Mimari (v2.0)

### Katmanlı Klasör Yapısı
```text
src/
├── app/
│   ├── api/
│   │   ├── cron/check/route.ts       # Zamanlanmış sunucu taraflı izleme (CRON_SECRET korumalı)
│   │   ├── monitors/route.ts         # Public GET / Admin POST
│   │   ├── monitors/[id]/route.ts    # Admin PATCH / DELETE
│   │   ├── monitors/reorder/route.ts # Admin sıralama güncelleme
│   │   └── auth/                     # Login / Logout / Session / Setup
│   ├── admin/                        # Sunucu doğrulamalı korumalı admin paneli
│   ├── login/                        # Giriş / ilk kurulum sayfası
│   └── page.tsx                      # Public durum sayfası (SSR + periyodik yenileme)
├── components/
│   ├── ui/                           # Tekrar kullanılabilir temel bileşenler (Modal, Button, Badge)
│   ├── dashboard/                    # StatusBanner, StatusCard, Sparkline, UptimeBar
│   └── admin/                        # MonitorFormModal, SortableMonitorList, AlertSettings
├── lib/
│   ├── db/                           # Veritabanı şeması ve sorgular (Prisma/Drizzle veya SQLite/Postgres)
│   ├── monitoring/
│   │   ├── checker.ts                # SSRF korumalı HTTP & paralel TLS kontrol motoru
│   │   └── ssrf-guard.ts             # DNS çözümleme + özel IP bloklama
│   ├── alerts/
│   │   ├── resend.ts                 # Resend istemcisi ve şablonlar
│   │   └── evaluator.ts              # Durum geçişi, retry ve cooldown değerlendiricisi
│   ├── auth/                         # Password hashing (scrypt/argon2) + HttpOnly JWT/Session cookie
│   └── validation/                   # Zod şemaları
├── types/                            # Merkezi TypeScript tipleri (Monitor, CheckLog, Incident, Alert)
└── i18n/                             # Tam kapsamlı TR/EN çeviri sözlükleri
```

### Veri Modeli (Önerilen Çekirdek Tablolar)
1. **`monitors`**: `id`, `name`, `url`, `type`, `position`, `isActive`, `checkIntervalSec`, `currentStatus`, `lastResponseMs`, `sslValid`, `sslDaysRemaining`, `sslExpiryDate`, `consecutiveFailures`, `lastCheckedAt`, `createdAt`, `updatedAt`
2. **`check_logs`**: `id`, `monitorId`, `status`, `statusCode`, `responseMs`, `errorMessage`, `checkedAt` (son 24s / 7g / 30g uptime ve sparkline için)
3. **`incidents`**: `id`, `monitorId`, `startedAt`, `resolvedAt`, `status` (`open` | `resolved`), `summary`
4. **`alert_logs`**: `id`, `monitorId`, `type` (`down` | `recovery` | `ssl_expiring`), `recipient`, `sentAt`, `providerMessageId` (Resend cooldown & kota koruması için)
5. **`admin_users`**: `id`, `email`, `passwordHash`, `createdAt`

### Veritabanı ve Kalıcılık Stratejisi (Kesinleşen Karar)
Mevcut canlı yapı **bozulmayacak** ve sıfır maliyet ilkesi korunacaktır:
1. **Varsayılan Mod (Sıfır Kurulum / Mevcut Uyumluluk):** Harici veritabanı zorunluluğu olmadan, mevcut çalışan akışı koruyan temiz bir **Storage Adapter / Repository** katmanı kullanılır.
2. **Opsiyonel Ücretsiz Kalıcı Katman (Daha Kapsamlı & 0 \$ Alternatif):** İstenildiğinde tek bir ortam değişkeni (`DATABASE_URL`) ile geçilebilecek en kapsamlı ücretsiz alternatif olarak **Turso (libSQL / SQLite)** (ücretsiz plan: 9 GB depolama, ayda 1 milyar okuma, soğuk başlangıç yok, \$0/ay) mimari olarak desteklenecektir.

### İzleme (Polling) Stratejisi (Kesinleşen Karar)
- Mevcut çalışan istemci + Server Action izleme yapısı **korunacaktır**.
- Bu yapının içindeki hatalar (staled closure, `useEffect` bağımlılığı yüzünden sıfırlanan interval, temizlenmeyen `setTimeout`, SSL + HTTP ardışık gecikme şişmesi ve SSRF açığı) giderilerek kararlı ve güvenli hale getirilecektir.
