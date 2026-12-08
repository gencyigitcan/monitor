# 07 — Git Branch Stratejisi, Versiyonlama ve CI/CD Süreci

## 1. Versiyonlama Standardı (SemVer)
- Mevcut canlı sürüm: `v1.x` (`package.json` şu an `0.1.0` olarak işaretli).
- Yeni mimari ve güvenlik dönüşümü: **`v2.0.0`** (Major Release).
- Tüm fazlar sırayla branch'ler üzerinden geliştirilir, CI kontrollerinden geçer, PR ile `main` dalına birleştirilir ve son aşamada `v2.0.0` etiketi (`git tag v2.0.0`) kesilir.

## 2. Branch Adlandırma Kuralı
`main` dalına doğrudan geliştirme commit'i atılmaz. Her iş paketi kendi branch'inde yürütülür:

| Tür | Format | Örnek |
|---|---|---|
| Dokümantasyon / Agents | `docs/<konu>` | `docs/v2-agents-architecture` |
| Yeni Özellik | `feat/<konu>` | `feat/v2-resend-alerts` |
| Güvenlik / Hata Düzeltme | `fix/<konu>` | `fix/v2-ssrf-and-auth` |
| Altyapı / CI-CD / Refactor | `chore/<konu>` | `chore/v2-ci-cd-pipeline` |

## 3. Commit Mesaj Standardı (Conventional Commits)
- `docs: ...` — Dokümantasyon ve AGENTS dosyaları
- `feat: ...` — Yeni kullanıcı/sistem özelliği
- `fix: ...` — Hata veya güvenlik düzeltmesi
- `refactor: ...` — Davranış değiştirmeyen kod iyileştirmesi
- `test: ...` — Birim / entegrasyon testleri
- `chore: ...` — Bağımlılık, CI/CD, sürüm yükseltme

## 4. Planlanan GitHub Actions CI/CD Hattı (`.github/workflows/`)

### `ci.yml` (Her PR ve `main` push'unda otomatik çalışır)
1. **Paket Yöneticisi Standardı (`pnpm`):** Depo tamamen **`pnpm`** (`pnpm-lock.yaml`) ile yönetilir; `package-lock.json` kaldırılır. CI'da `pnpm/action-setup` + `pnpm install --frozen-lockfile` kullanılır.
2. **Type Check:** `pnpm typecheck` (`tsc --noEmit`)
3. **Lint:** `pnpm lint`
4. **Unit & Security Tests:** `pnpm test` (Vitest — SSRF guard, alert cooldown/retry, auth hashing testleri)
5. **Production Build:** `pnpm build`

### `release.yml` (v2.0.0 etiketi atıldığında)
- Otomatik GitHub Release oluşturma ve changelog üretimi.

### Vercel Preview & Production Deployment
- Her PR açıldığında Vercel otomatik **Preview URL** üretir.
- `main` dalına merge sonrası **Production** yayına alınır.
- Mevcut çalışan izleme/polling yapısı korunur; harici cron servisi zorunlu tutulmaz.

## 5. Sıralı Branch ve Push Akışı
Her fazda izlenecek adımlar:
1. `main` dalından yeni branch açılır (`git checkout -b <branch-adı>`).
2. Yalnızca o fazın kapsamındaki değişiklikler yapılır ve doğrulanır (typecheck + lint + test + build).
3. Temiz, atomik commit'ler oluşturulur.
4. `git push -u origin <branch-adı>` ile GitHub'a gönderilir.
5. PR açılır, CI yeşil olduktan sonra `main`'e birleştirilir ve sonraki faza geçilir.
