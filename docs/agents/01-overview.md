# 01 — Ürün Özeti ve Vizyon (Pulse v2.0)

## Ürün Nedir?
**Pulse**, web sitelerinin, alt alan adlarının (subdomain) ve API uç noktalarının canlı durumunu (uptime), yanıt süresini (latency) ve SSL sertifika geçerliliğini takip eden, sakin ve kullanıcı dostu tasarıma sahip bir **durum izleme (status monitoring)** uygulamasıdır.

## Mevcut Sürümün (v1 / `0.1.0`) Çözdüğü Sorunlar
- Web sitelerinin HTTP/HTTPS erişilebilirliğini sunucu taraflı (`Next.js Server Actions`) kontrol etme.
- HTTPS hedefleri için TLS bağlantısı üzerinden SSL sertifikasının kalan gün sayısını hesaplama.
- Herkese açık (public) bir durum panosu ve sürükle-bırak (`@dnd-kit`) destekli yönetici (admin) görünümü sunma.
- İngilizce (`en`) ve Türkçe (`tr`) çift dil desteği.

## Mevcut Sürümün Kritik Kısıtları (Neden v2.0 Gerekli?)
1. **Gerçek Kalıcılık Yok (`localStorage` bağımlılığı):** Monitör listesi sadece tarayıcının `localStorage` alanında tutuluyor. Admin'in eklediği monitörleri başka kullanıcılar görmüyor; tarayıcı kapalıyken izleme yapılmıyor.
2. **Gerçek Güvenlik Yok:** Admin girişi `localStorage` + `btoa()` (Base64) ile yapılıyor; `checkSiteStatus` Server Action'ı SSRF saldırısına açık.
3. **Kesinti Bildirimi Yok:** Bir servis düştüğünde veya SSL sertifikası bitmeye yaklaştığında yöneticiye e-posta bildirimi gitmiyor.
4. **Eksik/Bozuk UI Özellikleri:** Monitör silme butonu arayüzde hiç render edilmiyor; Tailwind CSS kurulu olmadığı halde bileşenlerde çok sayıda Tailwind sınıfı kullanılmış.

## v2.0 Hedefleri
- **Sunucu Taraflı Kalıcılık ve Otomatik İzleme:** Monitörler ve geçmiş kayıtları veritabanında saklanacak; arka plan zamanlayıcısı (Cron) tarayıcı kapalı olsa bile servisleri kontrol edecek.
- **Resend (Ücretsiz Plan) ile Akıllı E-posta Bildirimleri:** Servis düştüğünde, tekrar ayağa kalktığında ve SSL sertifikası kritik eşiğe indiğinde ücretsiz kota dostu (cooldown + doğrulama tekrarlı) e-posta uyarıları.
- **Üretim Seviyesi Güvenlik:** Gerçek sunucu taraflı kimlik doğrulama, SSRF koruması, rate limiting ve HTTP güvenlik başlıkları.
- **Tutarlı ve Modern Ön Yüz:** Sıcak ve sakin Pulse kimliğini koruyarak eksik CSS/Tailwind sorunlarını çözme, karanlık mod, genel sistem durum bandı, uptime yüzdesi ve tam mobil uyumluluk.
- **Agents Mimarisi & CI/CD:** Yapay zeka ajanlarının ve geliştiricilerin güvenle çalışabileceği modüler dokümantasyon, otomatik test/lint/build hattı ve branch tabanlı sürüm yönetimi.

## Sabit Kısıtlar
- **E-posta Servisi:** **Resend** kullanılmaya devam edilecek (ücretsiz plan limitleri: günde 100, ayda 3.000 e-posta — detaylar için `06-resend-alerting.md`).
- **Barındırma:** Mevcut canlı ortamla uyumlu olacak şekilde **Vercel / Next.js App Router** uyumlu kalacak.
- **Dil Desteği:** Türkçe (`tr`) ve İngilizce (`en`) tam kapsamlı (hiçbir sabit İngilizce metin kalmadan) desteklenecek.
