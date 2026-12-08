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

## Faz 1 — CI/CD Temeli, `pnpm` Standardizasyonu ve Test Altyapısı
- **Branch:** `chore/v2-ci-cd-foundation`
- **Kapsam:**
  - Tüm yapının **`pnpm`** ile standardize edilmesi (`package-lock.json` silinir, `pnpm-lock.yaml` takip edilir, `packageManager` alanı eklenir).
  - `.env.example` oluşturulması.
  - GitHub Actions (`ci.yml`: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`) iş akışının eklenmesi.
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

## Faz 3 — İzleme Motoru İyileştirmesi ve Esnek Depolama Katmanı
- **Branch:** `feat/v2-monitoring-and-storage`
- **Kapsam:**
  - Mevcut çalışan polling yapısının korunarak hatalarının giderilmesi (`SiteContext` stale closure, biriken `setTimeout` ve gereksiz interval sıfırlanması düzeltmeleri).
  - Mevcut canlı yapıyı bozmayan temiz **Storage Adapter** soyutlaması (varsayılan sıfır kurulum modu + opsiyonel ücretsiz **Turso libSQL** uyumluluğu).
  - Merkezi `src/types/monitor.ts` tip tanımları ve `crypto.randomUUID()` geçişi.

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
  - Genel Sistem Durum Bandı (Overall Status Banner), uptime özeti ve durum çubukları.
  - Admin panelinde eksik **Silme (Delete)** ve **Düzenleme (Edit)** akışlarının tamamlanması; mobil uyumlu responsive yan menü (drawer).
  - Tüm eksik TR/EN çevirilerin tamamlanması, dinamik `<html lang>`.
  - Modal erişilebilirliği (`Escape`, `role="dialog"`, `aria-label`).

---

## Faz 6 — Sürüm 2.0.0 Yayını
- **Branch:** `chore/v2-release`
- **Kapsam:**
  - `package.json` sürümünün `2.0.0` yapılması.
  - `README.md` dosyasının v2.0 mimarisi, `pnpm` komutları, ortam değişkenleri ve kurulum adımlarıyla baştan güncellenmesi.
  - Son uçtan uca doğrulama (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`) ve `v2.0.0` Git tag + GitHub Release.

---

## Kesinleşen Mimari Kararlar
1. **Veritabanı / Kalıcılık:** Mevcut canlı yapı bozulmaz (sıfır maliyet). Temiz bir Storage Adapter katmanı kurulur; ileride istenirse \$0/ay **Turso (libSQL/SQLite)** ücretsiz planına geçilebilir.
2. **Paket Yöneticisi:** Tüm depo tek standart olarak **`pnpm`** kullanır (`package-lock.json` kaldırılır, `pnpm-lock.yaml` takip edilir).
3. **İzleme / Polling:** Mevcut çalışan izleme yapısı korunur; harici cron zorunlu tutulmaz, yalnızca polling bug'ları ve SSRF/latency sorunları düzeltilir.
