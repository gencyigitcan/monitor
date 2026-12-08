import type { CheckErrorCode } from '@/lib/monitoring/checker';

export interface DiagnosticReport {
  title: string;
  summary: string;
  possibleReasons: string[];
  recommendedActions: string[];
}

export interface DiagnosticInput {
  statusCode?: number;
  errorCode?: CheckErrorCode | string;
  errorDetail?: string;
  responseTime?: number;
}

const HTTP_DIAGNOSTICS: Record<number, DiagnosticReport> = {
  400: {
    title: 'HTTP 400 — Geçersiz İstek (Bad Request)',
    summary: 'Hedef sunucu gönderilen HTTP isteğini geçersiz olarak reddetti.',
    possibleReasons: [
      'Hedef URL formatı veya beklenen zorunlu query/header parametreleri değişmiş olabilir.',
      'Ön taraftaki ters vekil (reverse proxy / WAF) Pulse izleme isteğini reddediyor olabilir.',
    ],
    recommendedActions: [
      'Monitörde kayıtlı URL yolunu ve beklenen istek yöntemini (GET) doğrulayın.',
      'WAF veya reverse proxy kurallarında Pulse-Monitor/2.0 User-Agent erişimini kontrol edin.',
    ],
  },
  401: {
    title: 'HTTP 401 — Yetkisiz Erişim (Unauthorized)',
    summary: 'İzlenen uç nokta kimlik doğrulaması gerektiriyor ve anonim kontrol isteğini reddetti.',
    possibleReasons: [
      'Önceden herkese açık olan sağlık kontrolü (healthcheck) uç noktası oturum arkasına alınmış olabilir.',
      'API katmanında genel bir kimlik doğrulama duvarı (middleware) devreye girmiş olabilir.',
    ],
    recommendedActions: [
      'İzleme için kimlik doğrulaması gerektirmeyen ayrı bir `/health` veya `/api/health` uç noktası kullanın.',
    ],
  },
  403: {
    title: 'HTTP 403 — Erişim Yasak (Forbidden)',
    summary: 'Sunucu isteği aldı ancak erişim izni vermedi.',
    possibleReasons: [
      'Cloudflare, WAF veya güvenlik duvarı (firewall) bot koruması izleme sunucusunun IP adresini engellemiş olabilir.',
      'Sunucu klasör/dosya izinleri veya erişim politikası (ACL) değişmiş olabilir.',
    ],
    recommendedActions: [
      'Cloudflare / WAF güvenlik kayıtlarında engellenen istekleri inceleyin ve izleme isteğine izin verin.',
    ],
  },
  404: {
    title: 'HTTP 404 — Sayfa veya Uç Nokta Bulunamadı (Not Found)',
    summary: 'Sunucu ayakta ancak izlenen URL yolu artık sunucuda mevcut değil.',
    possibleReasons: [
      'Son dağıtım (deploy) sırasında ilgili rota silinmiş veya adı değiştirilmiş olabilir.',
      'Yanlış alt alan adı (subdomain) veya ters vekil yönlendirme (routing) yapılandırması olabilir.',
    ],
    recommendedActions: [
      'Son dağıtımı ve yönlendirme ayarlarını kontrol edin.',
      'Uç nokta taşındıysa Pulse yönetici panelinden monitör URL adresini güncelleyin.',
    ],
  },
  429: {
    title: 'HTTP 429 — Çok Fazla İstek (Rate Limit Aşıldı)',
    summary: 'Hedef servis istek hız sınırına ulaştı ve yeni istekleri geçici olarak reddediyor.',
    possibleReasons: [
      'Servis üzerindeki rate-limit politikası izleme sıklığına göre fazla dar olabilir.',
      'Servise dışarıdan olağan dışı yüksek trafik veya bot saldırısı geliyor olabilir.',
    ],
    recommendedActions: [
      'Hedef uygulamadaki hız sınırı (rate-limit) kayıtlarını ve trafik artışını inceleyin.',
    ],
  },
  500: {
    title: 'HTTP 500 — Sunucu İç Hatası (Internal Server Error)',
    summary: 'Uygulama sunucusu isteği işlerken beklenmeyen bir çalışma zamanı (runtime) hatası fırlattı.',
    possibleReasons: [
      'Son dağıtımda yakalanmayan bir kod hatası (exception) oluşmuş olabilir.',
      'Veritabanı bağlantısı kopmuş veya gerekli bir ortam değişkeni (env) eksik olabilir.',
      'Sunucu belleği (RAM) veya disk alanı dolmuş olabilir.',
    ],
    recommendedActions: [
      'Uygulama sunucusu hata kayıtlarını (application logs) hemen inceleyin.',
      'Veritabanı erişimini ve son yapılan deploy değişikliğini kontrol edin.',
    ],
  },
  502: {
    title: 'HTTP 502 — Geçersiz Ağ Geçidi (Bad Gateway)',
    summary: 'Ön taraftaki proxy/load balancer (Nginx, Cloudflare, Vercel vb.) arka plandaki uygulama sunucusundan geçerli bir yanıt alamadı.',
    possibleReasons: [
      'Arka plandaki uygulama süreci (Node.js, Docker konteyneri vb.) çökmüş veya yeniden başlıyor olabilir.',
      'Upstream port yapılandırması veya ağ bağlantısı kopmuş olabilir.',
    ],
    recommendedActions: [
      'Uygulama sürecinin / konteynerinin çalışır durumda olduğunu (process status / crash logs) kontrol edin.',
      'Proxy/Nginx upstream ayarlarını ve sunucu kaynak kullanımını doğrulayın.',
    ],
  },
  503: {
    title: 'HTTP 503 — Servis Kullanılamıyor (Service Unavailable)',
    summary: 'Sunucu şu anda isteği karşılayamıyor; aşırı yük altında veya bakım modunda.',
    possibleReasons: [
      'Servis planlı veya plansız bakım moduna geçmiş olabilir.',
      'CPU/RAM tükendiği için worker havuzu yeni istek kabul edemiyor olabilir.',
      'Bağımlı bir servis (veritabanı, önbellek) yanıt vermiyor olabilir.',
    ],
    recommendedActions: [
      'Sunucu kaynak kullanımını (CPU, RAM, bağlantı havuzu) ve sağlık durumunu kontrol edin.',
      'Otomatik ölçeklendirme veya yeniden başlatma (restart) durumunu inceleyin.',
    ],
  },
  504: {
    title: 'HTTP 504 — Ağ Geçidi Zaman Aşımı (Gateway Timeout)',
    summary: 'Ön taraftaki ağ geçidi, arka plandaki sunucudan belirlenen süre içinde yanıt alamadı.',
    possibleReasons: [
      'Yavaş çalışan bir veritabanı sorgusu veya kilitlenme (deadlock) isteği bekletiyor olabilir.',
      'Dış bir API bağımlılığı çok geç yanıt veriyor veya takılı kalmış olabilir.',
    ],
    recommendedActions: [
      'Yavaş sorgu (slow query) loglarını ve üçüncü parti API çağrılarını inceleyin.',
      'Arka uç sunucu yükünü ve zaman aşımı limitlerini kontrol edin.',
    ],
  },
};

export function diagnoseCheckFailure(input: DiagnosticInput): DiagnosticReport {
  const { statusCode = 0, errorCode, errorDetail } = input;

  if (statusCode > 0 && HTTP_DIAGNOSTICS[statusCode]) {
    return HTTP_DIAGNOSTICS[statusCode];
  }

  if (statusCode >= 500) {
    return {
      title: `HTTP ${statusCode} — Sunucu Hatası`,
      summary: `Hedef sunucu ${statusCode} durum koduyla hata döndürdü ve isteği tamamlayamadı.`,
      possibleReasons: [
        'Uygulama sunucusunda veya önündeki ters vekilde (reverse proxy) geçici bir arıza oluşmuş olabilir.',
        'Sunucu kaynakları (RAM/CPU) veya bağlı servisler yanıt vermiyor olabilir.',
      ],
      recommendedActions: [
        'Sunucu ve uygulama hata kayıtlarını kontrol edin.',
        'Gerekirse ilgili servisi veya konteyneri yeniden başlatın.',
      ],
    };
  }

  if (statusCode >= 400) {
    return {
      title: `HTTP ${statusCode} — İstemci / Erişim Hatası`,
      summary: `Sunucu izleme isteğine HTTP ${statusCode} hatası ile yanıt verdi.`,
      possibleReasons: [
        'İzlenen URL yolu, erişim izni veya güvenlik duvarı kuralı değişmiş olabilir.',
      ],
      recommendedActions: [
        'URL adresini tarayıcıdan test edin ve erişim kurallarını doğrulayın.',
      ],
    };
  }

  switch (errorCode) {
    case 'TIMEOUT':
      return {
        title: 'Bağlantı Zaman Aşımı (Timeout — 5 sn)',
        summary: 'Hedef sunucuya istek gönderildi ancak 5 saniye içinde hiçbir yanıt alınamadı.',
        possibleReasons: [
          'Sunucu aşırı yük altında olduğu için yanıt veremiyor veya donmuş olabilir.',
          'Güvenlik duvarı (firewall) paketleri sessizce düşürüyor (DROP) olabilir.',
          'Sunucuda ağ kesintisi veya veri merkezi erişim problemi yaşanıyor olabilir.',
        ],
        recommendedActions: [
          'Sunucuya SSH / panel üzerinden erişilip erişilemediğini ve CPU/RAM durumunu kontrol edin.',
          'Hosting / bulut sağlayıcınızın durum sayfasında bölgesel bir kesinti olup olmadığını inceleyin.',
        ],
      };

    case 'DNS_NOT_FOUND':
      return {
        title: 'DNS Çözümleme Hatası (Alan Adı Bulunamadı)',
        summary: 'İzlenen alan adı (domain) DNS sunucularında çözümlenemedi ve bir IP adresine ulaşılamadı.',
        possibleReasons: [
          'Alan adının süresi dolmuş veya DNS kayıtları (A / AAAA / CNAME) silinmiş/bozulmuş olabilir.',
          'DNS sağlayıcısında (Cloudflare, Route53 vb.) geçici bir kesinti yaşanıyor olabilir.',
          'Monitör eklenirken alan adı hatalı yazılmış olabilir.',
        ],
        recommendedActions: [
          'Alan adının A / CNAME kayıtlarını ve alan adı yenileme tarihini kontrol edin.',
          'Terminalden `dig` veya `nslookup` ile DNS yayılımını doğrulayın.',
        ],
      };

    case 'CONNECTION_REFUSED':
      return {
        title: 'Bağlantı Reddedildi (Connection Refused)',
        summary: 'Hedef sunucunun IP adresine ulaşıldı ancak ilgili port (80/443) gelen bağlantıyı reddetti.',
        possibleReasons: [
          'Web sunucusu (Nginx, Caddy, Apache) veya uygulama süreci tamamen durmuş olabilir.',
          'Sunucu yeniden başlamış ancak servis otomatik olarak ayağa kalkmamış olabilir.',
          'Servis beklenmeyen farklı bir portta dinliyor olabilir.',
        ],
        recommendedActions: [
          'Web sunucusunun ve uygulama servisinin çalıştığını doğrulayın (`systemctl status` / `docker ps`).',
          'Port 80 ve 443 dinleme durumunu kontrol edin.',
        ],
      };

    case 'CONNECTION_RESET':
      return {
        title: 'Bağlantı Aniden Kesildi (Connection Reset)',
        summary: 'Sunucu ile TCP bağlantısı kuruldu ancak yanıt tamamlanmadan karşı taraf bağlantıyı kapattı.',
        possibleReasons: [
          'Uygulama süreci isteği işlerken çökmüş (OOM Kill / crash) olabilir.',
          'Aradaki güvenlik duvarı veya yük dengeleyici bağlantıyı zorla sonlandırmış olabilir.',
        ],
        recommendedActions: [
          'Sunucu sistem kayıtlarında (`dmesg` / OOM killer) süreç çökmesi olup olmadığını inceleyin.',
          'Proxy / load balancer zaman aşımı ve bağlantı limitlerini kontrol edin.',
        ],
      };

    case 'TLS_ERROR':
      return {
        title: 'SSL / TLS Sertifika veya Güvenlik Hatası',
        summary: 'HTTPS bağlantısı sırasında güvenli TLS el sıkışması tamamlanamadı.',
        possibleReasons: [
          'SSL sertifikasının süresi dolmuş veya kendinden imzalı (self-signed) olabilir.',
          'Sertifika üzerindeki alan adı (CN/SAN) izlenen domain ile uyuşmuyor olabilir.',
          'Ara sertifika zinciri (intermediate chain) eksik yapılandırılmış olabilir.',
        ],
        recommendedActions: [
          'SSL sertifikasını yenileyin (örn. Let\'s Encrypt / Certbot) ve tam zincirin yüklü olduğunu doğrulayın.',
        ],
      };

    case 'SSRF_BLOCKED':
      return {
        title: 'Güvenlik Kuralı Engeli (Özel/Yerel Adres)',
        summary: 'Girilen adres yerel veya özel ağ aralığına çözümlendiği için güvenlik politikası gereği engellendi.',
        possibleReasons: [
          'Alan adı yanlışlıkla yerel bir IP adresine (`127.0.0.1`, `192.168.x.x` vb.) yönlendirilmiş olabilir.',
        ],
        recommendedActions: [
          'Monitör URL adresinin herkese açık (public) bir alan adı veya IP olduğunu doğrulayın.',
        ],
      };

    default:
      return {
        title: 'Ağ / Erişim Hatası',
        summary: errorDetail
          ? `Hedef servise erişilemedi. Teknik detay: ${errorDetail}`
          : 'Hedef servise ağ üzerinden ulaşılamadı.',
        possibleReasons: [
          'Sunucu kapalı, ağ bağlantısı kopuk veya erişim engellenmiş olabilir.',
          'Geçici bir internet/omurga yönlendirme problemi yaşanıyor olabilir.',
        ],
        recommendedActions: [
          'Servisi farklı bir ağdan kontrol edin ve sunucu durumunu inceleyin.',
        ],
      };
  }
}
