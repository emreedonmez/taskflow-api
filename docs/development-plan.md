# TaskFlow geliştirme planı

TaskFlow, kurum içi bir yazılım ekibindeki görevleri, projeleri ve iş yükünü yönetmek için tasarlanan Node.js REST API projesidir. Zorunlu kapsam beş görev işlemi, Express yönlendirmesi, istek günlüğü ve teslim kanıtıdır. Filtreleme, doğrulama ve üç temel rapor resmî isteğe bağlı kapsamı oluşturur. Çalışan ve proje yönetimi, işlem geçmişi ve ayrıntılı raporlar portföy kapsamına girer.

| Aşama                | Uygulama                                                                                     | Çıkış kontrolü                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| 1. Analiz ve tasarım | Ödev izlenebilirliği, HTTP sözleşmesi, ilişkisel model ve çalışma kuralları                  | Beş görev yolu ve tüm isteğe bağlı gereksinimler tasarımla eşleşir                |
| 2. Temel             | Node 24, Express, yapılandırma, bağlantı, migration, sağlık kontrolü ve Pino günlüğü         | Boş ve mevcut DB açılır, `/health` ve standart hata zarfı doğrulanır              |
| 3. Görevler          | Zod şemaları, görev oluşturma/listeleme/okuma/değiştirme/silme, çalışma koleksiyonu          | Gerçek SQLite üzerinden beş işlem ve silme sonrası 404                            |
| 4. Gelişmiş işlemler | Çalışanlar ve projeler, atama, aktivite, filtreler, arama ve raporlar                        | Durum ve atama işlemleri tutarlı, toplamlar test verisiyle eşleşir                |
| 5. Kalite            | Birim ve entegrasyon testleri, kapsam, güvenlik incelemesi, ESLint ve Prettier               | Çalıştırılan kontroller ve sonuçları rapora yazılır                               |
| 6. Teslim dosyaları  | OpenAPI 3.1, Swagger UI, seed, Postman, iki README, tanıtım PDF'si, Docker ve GitHub Actions | Belgeler çalışan API ile eşleşir. Görsel Postman kanıtı gerçek uygulamadan alınır |
| 7. Son kontrol       | Temiz klon, `npm ci`, migration, seed, HTTP ve Postman denemesi, `npm run check`, denetim    | Yerel doğrulama, uzak CI ve form teslimi için ayrı durum kaydedilir               |

## Tasarım kararları

- Node.js 24 LTS'nin `node:sqlite` modülü ayrı bir yerel derleme gerektirmez. SQLite tek dosyalı yerel kullanım için uygundur. Eşzamanlı sürücü ve tek süreç yaklaşımı yüksek yazma yükü için tasarlanmadı.
- API standart HTTP yanıtları, kökten `/tasks` yolları, sıkı JSON doğrulaması ve işlem kimlikleri kullanır. PUT düzenlenebilir alanları değiştirir. PATCH yalnızca gönderilen alanları değiştirir.
- Görev ataması ve aktivite geçmişi aynı SQLite transaction'ında yazılır. Çalışan ve proje silme işlemleri ilgili görevler varken 409 döndürür.
- Tarihler UTC'de saklanır. Testler sabit saat ve ayrı bellek içi/geçici SQLite dosyaları kullanır. Demo verisi ayrı bir komutla yüklenir.
- GitHub ve Google Form teslimi, yerel testler ve CLI kanıtından ayrı doğrulama gerektirir. Docker, npm kurulumuna ek bir çalıştırma yoludur.

## Bağlantılı tasarım belgeleri

[Mimari](architecture.md) · [Veri modeli](data-model.md) · [API tasarımı](api-design.md) · [Gereksinim izlenebilirliği](requirements-traceability.md)
