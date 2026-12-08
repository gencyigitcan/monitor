# AGENTS.md — Pulse Status Monitoring (v2.0)

Bu dosya, bu depoda çalışan tüm AI ajanları ve geliştiriciler için **ana giriş noktasıdır**.
Tüm teknik dokümantasyon tek bir büyük dosyaya yığılmak yerine `docs/agents/` klasörü altında modüler olarak ayrıştırılmıştır.

> **Kural:** Herhangi bir değişiklik yapmadan önce görevinle ilgili modüler dokümanları oku.

## Modüler Dokümantasyon Dizini (`docs/agents/`)

| Dosya | Kapsam |
|---|---|
| [`docs/agents/01-overview.md`](docs/agents/01-overview.md) | Ürün vizyonu, mevcut çözdüğü sorunlar, v2.0 hedefleri ve sabit kısıtlar (Resend) |
| [`docs/agents/02-architecture.md`](docs/agents/02-architecture.md) | Mevcut v1 mimarisi ve v2.0 hedef katmanlı mimari + veri modeli |
| [`docs/agents/03-audit-report.md`](docs/agents/03-audit-report.md) | Satır satır kod kalitesi, hata (bug), ölü kod ve depo hijyeni denetimi |
| [`docs/agents/04-security.md`](docs/agents/04-security.md) | Güvenlik açıkları (SSRF, Auth, TLS, Headers) ve değiştirilemez güvenlik kuralları |
| [`docs/agents/05-frontend-design.md`](docs/agents/05-frontend-design.md) | Marka kimliği, eksik CSS/Tailwind sorunları, erişilebilirlik ve v2.0 UI/UX kararları |
| [`docs/agents/06-resend-alerting.md`](docs/agents/06-resend-alerting.md) | Resend ücretsiz plan kısıtlarına uygun bildirim, retry ve cooldown mimarisi |
| [`docs/agents/07-git-cicd-workflow.md`](docs/agents/07-git-cicd-workflow.md) | v2.0.0 SemVer, branch stratejisi, commit standardı ve GitHub Actions CI/CD hattı |
| [`docs/agents/08-roadmap-v2.md`](docs/agents/08-roadmap-v2.md) | Fazlara ve branch'lere ayrılmış v2.0.0 uygulama yol haritası |
| [`docs/agents/09-agent-rules.md`](docs/agents/09-agent-rules.md) | AI ajanları için zorunlu kodlama, güvenlik ve teslim öncesi (PR gate) kuralları |

## Hızlı Özet (Değiştirilemez İlkeler)
- **E-posta Sağlayıcısı:** Yalnızca **Resend** (ücretsiz plan: 100/gün, 3.000/ay) — cooldown + doğrulama tekrarı zorunlu.
- **Güvenlik:** `localStorage` tabanlı auth ve SSRF kontrolsüz `fetch`/`tls` kesinlikle yasaktır.
- **Sürüm & Git:** `main` dalına doğrudan commit atılmaz; her faz kendi branch'inde geliştirilir ve CI'dan geçer.
- **Dil Desteği:** Kullanıcıya görünen tüm metinler `tr` ve `en` olarak `src/i18n/translations.ts` üzerinden sağlanır.
