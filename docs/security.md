# Güvenlik ve çalışma sınırları

TaskFlow yerel kullanım ve güvenilen geliştirme ağları için tasarlandı. Kimlik doğrulama ve yetkilendirme kapsam dışındadır. API'yi güvenilmeyen bir ağa açmadan önce kullanıcı kimliği, yetki kontrolü ve güvenli ağ yapılandırması eklenmelidir. GitHub teslimi yalnızca kaynak kod deposunun erişilebilir olmasını gerektirir.

| Denetim         | Uygulama                                                                                                                                                                                                  |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ağ kapsamı      | Varsayılan dinleyici `127.0.0.1`. Docker örneğinde host yayınlaması `127.0.0.1:3000` ile sınırlı.                                                                                                         |
| HTTP başlıkları | Helmet, içerik güvenlik politikasını ve `nosniff` başlığını etkinleştirir. `X-Powered-By` kapalıdır. Swagger kaynakları yerelden yüklenir.                                                                |
| Girdi           | Zod, gövde alanlarını, rota kimliklerini ve sorgu parametrelerini doğrular. JSON sınırı 32 KiB'dir. Sıkıştırılmış gövdeler reddedilir.                                                                    |
| SQL             | Alan değerleri bağlı parametrelerle geçirilir. Sıralama, sabit ifadelerden seçilir. Yabancı anahtarlar her bağlantıda etkindir.                                                                           |
| Hatalar         | Bilinen iş kuralı hataları açıklayıcıdır. Beklenmeyen hatalarda istemci genel bir mesajla istek kimliğini alır.                                                                                           |
| Günlük          | Pino metodu, rota şablonunu, UTC zamanı, durum kodunu ve süreyi yazar. Sorgu dizgileri, gövdeler ve yetkilendirme başlıkları istek günlüğüne yazılmaz. Eşleşmeyen yollar `(unmatched)` olarak kaydedilir. |
| Yaşam döngüsü   | `SIGINT` ve `SIGTERM` dinleyiciyi kapatır. Etkin isteklere bitmeleri için süre verilir, sonra SQLite bağlantısı kapanır.                                                                                  |

Swagger aynı origin'i kullandığı için uygulama bir CORS izin listesi açmaz. Yerel kapsamda uygulama seviyesinde hız sınırı uygulanmaz. SQLite WAL ve sınırlı bekleme süresi tek süreçli kullanım için seçildi. Canlı SQLite dosyasını ve yan dosyalarını yedeklemek için SQLite uyumlu bir yedekleme yöntemi kullanın veya önce uygulamayı kapatın.

Swagger UI paketinin kurulum analitiği `package.json` üzerinden kapalıdır. Postman CLI, sabitlenmiş sürümle yalnızca isteğe bağlı olarak `npm run test:postman` üzerinden çağrılır. Bağımlılık incelemesini `npm audit --audit-level=low` ile tekrarlayın. `npm run check` proje kontrollerini çalıştırır. [Test raporu](test-report.md) yürütülen kontrolleri ve doğrulama durumunu gösterir.
