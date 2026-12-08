# 03 — Kod Kalitesi ve Hata Denetim Raporu

Bu rapor, mevcut kod tabanının tamamı (`src/**`, `package.json`, `next.config.ts`, `README.md`) satır satır incelenerek çıkarılmıştır.

## Kritik Hatalar (Bugs)

| # | Önem | Dosya & Satır | Sorun |
|---|---|---|---|
| B1 | **Kritik** | `src/components/StatusCard.tsx:112-194` | **Silme (Delete) butonu yok.** `AdminPage` -> `SortableItem` -> `StatusCard` zinciri `onDelete` prop'unu iletiyor ancak `StatusCard` bu prop'u yalnızca sürükleme tutamacını (`GripVertical`) göstermek için kullanıyor. Arayüzde monitör silme butonu hiç render edilmiyor. |
| B2 | **Kritik** | `src/context/SiteContext.tsx:71-82` | **Bozuk polling döngüsü ve stale closure.** `useEffect` bağımlılığı `[isLoaded, sites]`. Her 5 saniyede `refreshSite` çağrısı `sites` state'ini değiştirince interval yeniden kuruluyor; içindeki `setTimeout` zamanlayıcıları temizlenmiyor. Ayrıca `refreshSite` içindeki `sites.find()` eski closure'dan okuyarak `history` dizisinde yarış durumu (race condition) oluşturuyor. |
| B3 | **Yüksek** | `src/app/actions.ts:62-88` | **Şişirilmiş yanıt süresi (latency).** `start = Date.now()` SSL kontrolünden önce alınıyor ve `getSSLExpiry()` ile `fetch()` ardışık çalışıyor. HTTP yanıt süresine tüm TLS el sıkışma süresi ekleniyor. |
| B4 | **Yüksek** | `src/components/AddSiteModal.tsx:21-29` | **Sahte (mock) veriyle monitör ekleme.** Yeni monitör eklendiğinde gerçek kontrol yerine `status: 'online'`, `responseTime: Math.floor(Math.random() * 200) + 20` ve `lastChecked: 'Just now'` atanıyor. Seçilen `type` (`https`/`http`/`api`) alanı `SiteData` tipinde yok ve hiçbir yerde kullanılmıyor. |
| B5 | **Yüksek** | `src/app/globals.css` & tüm bileşenler | **Tailwind CSS kurulu değil ama Tailwind sınıfları kullanılmış.** `package.json` içinde `tailwindcss` yok; buna rağmen `AdminLayout`, `AdminPage`, `LoginPage`, `StatusCard`, `LandingSections`, `ConfirmModal` dosyalarında `max-w-4xl`, `mx-auto`, `min-h-screen`, `mb-8`, `p-8`, `p-12`, `w-full`, `justify-end`, `items-start`, `items-end`, `text-red-500`, `animate-spin`, `hover:bg-gray-50`, `col-span-full`, `flex-1`, `flex-wrap`, `gap-6`, `mt-4` gibi onlarca tanımsız sınıf kullanılmış ve sessizce etkisiz kalıyor. |
| B6 | **Orta** | `src/components/StatusCard.tsx:145` | **Kırık dış bağlantı.** `href={`https://${site.domain}`}` — kullanıcı `https://example.com` veya `http://example.com` girdiğinde link `https://https://example.com` oluyor. |
| B7 | **Orta** | `src/components/Header.tsx:36` & `StatusCard.tsx:121` | **Tanımsız CSS sınıfı ve token.** `.button-text` sınıfı ve `--color-text-secondary` değişkeni `globals.css` içinde tanımlı değil. |
| B8 | **Orta** | `src/context/AuthContext.tsx:82` | **SSR boşaltma.** `{!isLoading && children}` ilk yüklemede tüm sayfayı gizleyerek SSR çıktısını ve SEO'yu bozuyor, ekranda beyaz parlamaya (FOUC) yol açıyor. |

## Ölü Kod, Tip Güvenliği ve Hijyen Sorunları

1. **Ölü Dosya:** `src/components/LoginModal.tsx` hiçbir yerde import edilmiyor (ve içinde `password === 'admin'` sabit şifresi duruyor).
2. **Kullanılmayan Import:** `src/app/actions.ts:16` satırında `const net = await import('net')` kullanılmıyor; `LandingSections.tsx:4` içinde `ArrowRight` import edilmiş ama kullanılmıyor.
3. **Zayıf Tip Güvenliği (`any`):**
   - `src/app/admin/page.tsx:49`: `const handleAdd = (data: any)`
   - `src/components/AddSiteModal.tsx:9`: `onAdd: (site: any) => void`
   - `src/components/StatusCard.tsx:26`: `dragHandleProps?: any`
4. **Eski API Kullanımı:** `Math.random().toString(36).substr(2, 9)` (`SiteContext.tsx:86`, `ToastProvider.tsx:32`) — `substr` kullanımdan kalktı; `crypto.randomUUID()` kullanılmalı.
5. **Eksik Çeviriler (i18n):**
   - `AddSiteModal.tsx`, `ConfirmModal.tsx`, `AdminLayout` (`Dashboard`, `View Live Site`, `Logout`), `StatusCard.tsx` (`Expired`, `days`, `Secure`, `Unsecured`, `Instant Check`, `Latency History`) ve `LoginPage.tsx:33` sabit İngilizce metinler içeriyor.
   - `src/app/layout.tsx:20` `<html lang="en">` sabit; aktif dile göre güncellenmiyor.
6. **Depo Hijyeni:**
   - Kök dizinde hem takip edilen `package-lock.json` hem de takip edilmeyen `pnpm-lock.yaml` bulunuyor (tek paket yöneticisi standardize edilmeli).
   - `README.md` güncel değil (Next.js 14, 60 saniye polling, `Password: admin` yazıyor; gerçekte Next.js 16.1.1, 5 saniye polling ve setup modu var).
   - Otomatik test (unit/integration/E2E) ve GitHub Actions CI iş akışı mevcut değil.
