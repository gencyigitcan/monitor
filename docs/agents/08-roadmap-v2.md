# 08 — Pulse v2.0 Uygulama Yol Haritası

Bu yol haritası, mevcut canlı uygulamayı bozmadan adım adım **v2.0.0** sürümüne taşımak için fazlara ve Git branch'lerine bölünmüştür.

---

## Faz 0 — Agents Mimarisi, Denetim ve Planlama (Mevcut Faz)
- **Branch:** `docs/v2-agents-architecture`
- **Kapsam:**
  - Kök `AGENTS.md` dizin dosyası ve `docs/agents/*.md` modüler dokümanlarının oluşturulması.
  - Mimari, kod, güvenlik, ön yüz ve Resend bildirim analizlerinin tamamlanması.
  - v2.0 yol haritası ve teknik kararların kullanıcı onayına sunulması.
- **Çıktı:** Bu branch GitHub'a gönderilip `main`'e alınır.

---

## Faz 1 — CI/CD Temeli, Paket Hijyeni ve Test Altyapısı
- **Branch:** `chore/v2-ci-cd-foundation`
- **Kapsam:**
  - Çift lockfile çakışmasının giderilmesi (`pnpm-lock.yaml` vs `package-lock.json` tekilleştirme).
  - `.env.example` oluşturulması.
  - GitHub Actions (`ci.yml`: typecheck, lint, test, build) iş akışının eklenmesi.
  - Vitest test altyapısının kurulması.
  - Ölü dosyaların (`LoginModal.tsx`) ve kullanılmayan import'ların temizlenmesi.

---

## Faz 2 — Güvenlik Sertleştirme ve Sunucu Taraflı Auth
- **Branch:** `feat/v2-security-and-auth`
- **Kapsam:**
  - `src/lib/monitoring/ssrf-guard.ts`: URL + DNS + özel IP bloklama koruması + birim testleri.
  - `src/lib/monitoring/checker.ts`: Paralel HTTP + TLS kontrolü, gerçek `socket.authorized` doğrulaması, doğru latency ölçümü.
  - `src/lib/auth/`: `crypto.scrypt` şifre hashleme, `HttpOnly` imzalı session cookie, `middleware.ts` ile `/admin` koruması.
  - `next.config.ts` güvenlik başlıkları (CSP, X-Frame-Options, nosniff, Referrer-Policy).
  - `zod` ile tüm giriş doğrulamaları.

---

## Faz 3 — Veritabanı Kalıcılığı ve Sunucu Taraflı İzleme (Cron)
- **Branch:** `feat/v2-persistence-and-cron`
- **Kapsam:**
  - Seçilen veritabanı (örn. Turso/Neon + Drizzle ORM) şeması: `monitors`, `check_logs`, `incidents`, `alert_logs`, `admin_users`.
  - CRUD API uç noktaları (`/api/monitors`, `/api/monitors/[id]`, `/api/monitors/reorder`).
  - `GET /api/cron/check` (`CRON_SECRET` korumalı) zamanlanmış kontrol motoru ve `vercel.json` cron tanımı.
  - `SiteContext` içindeki bozuk 5 saniyelik polling ve `localStorage` bağımlılığının kaldırılarak sunucu verisine bağlanması.

---

## Faz 4 — Resend E-posta Uyarı Motoru (Ücretsiz Plan Uyumlu)
- **Branch:** `feat/v2-resend-alerting`
- **Kapsam:**
  - `resend` paketinin eklenmesi ve `src/lib/alerts/resend.ts` istemcisinin yazılması.
  - `src/lib/alerts/evaluator.ts`: 2 ardışık hata doğrulaması, durum geçişi (`down`/`recovery`), SSL eşik uyarıları (14/7/3/1 gün), 15 dk cooldown ve günlük 90 e-posta yumuşak kota koruması + birim testleri.
  - TR/EN HTML e-posta şablonları.
  - Admin panelinde bildirim alıcı ayarları ve "Test E-postası Gönder" özelliği.

---

## Faz 5 — Ön Yüz Tasarım Yenilemesi, Tailwind v4 ve UX
- **Branch:** `feat/v2-ui-ux-overhaul`
- **Kapsam:**
  - Tailwind CSS v4 kurulumu ve sıcak Pulse renk token'larının (`--color-bg-app`, `--color-primary`) korunması + **Dark Mode** desteği.
  - Genel Sistem Durum Bandı (Overall Status Banner), 24s/30g uptime yüzdesi ve durum çubukları.
  - Admin panelinde eksik **Silme (Delete)** ve **Düzenleme (Edit)** akışlarının tamamlanması; mobil uyumlu responsive yan menü (drawer).
  - Tüm eksik TR/EN çevirilerin tamamlanması, dinamik `<html lang>`.
  - Modal erişilebilirliği (`Escape`, `role="dialog"`, `aria-label`).

---

## Faz 6 — Sürüm 2.0.0 Yayını
- **Branch:** `chore/v2-release`
- **Kapsam:**
  - `package.json` sürümünün `2.0.0` yapılması.
  - `README.md` dosyasının v2.0 mimarisi, ortam değişkenleri ve kurulum adımlarıyla baştan güncellenmesi.
  - Son uçtan uca doğrulama (lint, typecheck, test, build) ve `v2.0.0` Git tag + GitHub Release.

---

## Başlamadan Önce Onay Bekleyen 3 Karar
1. **Veritabanı Tercihi:** Turso (libSQL/SQLite, ücretsiz plan) mı yoksa Neon / Supabase (PostgreSQL, ücretsiz plan) mı kullanalım?
2. **Paket Yöneticisi:** `npm` (`package-lock.json`) ile mi yoksa `pnpm` (`pnpm-lock.yaml`) ile mi devam edelim?
3. **Cron Çalıştırma Yöntemi:** Vercel Cron (ücretsiz Hobby planda günde 1 kez sınırlı) yerine sık kontrol (ör. 1-5 dakikada bir) için GitHub Actions scheduled workflow veya ücretsiz harici cron (cron-job.org) destekli `/api/cron/check` uç noktası mı kuralım? *(Öneri: `/api/cron/check` uç noktasını `CRON_SECRET` ile koruyup hem Vercel Cron hem de ücretsiz 5 dakikalık GitHub Actions/cron-job.org ile çalışacak şekilde tasarlamak.)*
