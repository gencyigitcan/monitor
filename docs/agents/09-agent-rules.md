# 09 — AI Ajanları ve Geliştiriciler İçin Çalışma Kuralları

Bu projede çalışan tüm yapay zeka ajanları (Antigravity, Claude Code, Codex, Cursor vb.) ve geliştiriciler aşağıdaki kurallara uymak zorundadır.

## 1. Kod Yazmadan Önce
- İlgili `docs/agents/*.md` dosyasını mutlaka oku; varsayım yapma.
- Her zaman `main` dalından uygun isimle yeni bir branch aç (`07-git-cicd-workflow.md`); `main` dalına doğrudan commit atma.
- Yeni bir paket eklemeden önce mevcut `package.json` bağımlılıklarını kontrol et.

## 2. Kodlama ve Tip Güvenliği Kuralları
- TypeScript `strict: true` kurallarına uy; yeni kodda `any` kullanma.
- Tüm domain tiplerini `src/types/` altında merkezi olarak tut (UI bileşenlerinin içine gömme).
- Rastgele kimlik üretimi için `Math.random().substr(...)` yerine `crypto.randomUUID()` kullan.
- Tüm kullanıcı girdilerini ve API gövdelerini `zod` ile doğrula.
- Kullanıcıya görünen her metni `src/i18n/translations.ts` içine hem `tr` hem `en` olarak ekle; bileşenlere sabit metin (hardcoded string) yazma.

## 3. Güvenlik ve Resend Kuralları
- `04-security.md` kurallarını ihlal eden (ör. `localStorage` auth, SSRF kontrolsüz `fetch`, `NEXT_PUBLIC_` altında gizli anahtar) hiçbir kod kabul edilmez.
- `06-resend-alerting.md` kurallarını ihlal eden (cooldown/retry olmadan e-posta atan) hiçbir bildirim kodu kabul edilmez.
- Testlerde gerçek Resend API'sine istek atma; Resend istemcisini mock'la.

## 4. UI ve Erişilebilirlik Kuralları
- Pulse'un sıcak ve sakin görsel kimliğini (`#FDFBF7` / `#FF7E5F` ve karanlık mod karşılıkları) koru.
- Tüm modallar `Escape` tuşu ve arka plan tıklamasıyla kapanmalı, `role="dialog"` ve `aria-modal="true"` içermelidir.
- İkon butonlarının tamamında `aria-label` bulunmalıdır.

## 5. Teslim Öncesi Doğrulama Kontrol Listesi (PR Gate)
Her branch push edilmeden önce şu kontroller geçmelidir (yalnızca `pnpm` kullanılır):
- [ ] `pnpm typecheck` hatasız
- [ ] `pnpm lint` hatasız
- [ ] `pnpm test` tüm testler yeşil
- [ ] `pnpm build` hatasız
- [ ] Yeni/değişen ortam değişkenleri `.env.example` dosyasına eklendi
- [ ] İlgili `docs/agents/*.md` dosyası mimari değişiklik varsa güncellendi
