# Gereksinim izlenebilirliği

Uygulama, otomatik test, gerçek HTTP çalıştırması ve teslim kanıtları aşağıda eşleştirilmiştir. Kurumun puanları değerlendirme ağırlığıdır. Burada proje için puan hesaplanmamıştır.

## Resmî değerlendirme ölçütleri

| Ölçüt               | Ağırlık | Uygulama ve kanıt                                                                                                                                                                       |
| ------------------- | ------: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CRUD                |      30 | Beş `/tasks` işlemi, [görev rotaları](../src/routes/tasks.js), [görev testi](../tests/integration/task-crud.test.js), [Postman klasörü 01](../postman/TaskFlow.postman_collection.json) |
| Yönlendirme         |      15 | [Express uygulaması](../src/app.js), [kaynak yönlendiricileri](../src/routes/), sabit yolları sınayan [görev sorgusu testleri](../tests/integration/task-queries.test.js)               |
| Temel günlük        |      15 | [İstek günlüğü](../src/middlewares/request-log.js), [HTTP ve günlük testleri](../tests/integration/reliability.test.js), [test raporu](test-report.md)                                  |
| Kod kalitesi        |      15 | [Katmanlı mimari](architecture.md), [migration](../database/migrations/001_initial.sql), ESLint ve Prettier, [kapsam ve bağımlılık ölçümleri](test-report.md)                           |
| Temel dokümantasyon |      15 | [Türkçe README](../README.tr.md), [İngilizce README](../README.md), [tanıtım PDF'si](Backend-Gelistirme-Proje-Envanteri.pdf), [tasarım belgeleri](development-plan.md)                  |
| Postman testi       |      10 | [Koleksiyon ve yerel ortam](../postman/), [gerçek masaüstü kanıtı dizini](screenshots/README.md), [CLI sonuçları](test-report.md)                                                       |

## Zorunlu teslimler

|  No | Gereksinim                                  | Kaynak ve doğrulama                                                                                                                                       |
| --: | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
|   1 | Node.js ve Express REST API                 | [Paket](../package.json), [sunucu](../src/server.js), `npm start`, `/health`, gerçek HTTP koleksiyonu                                                     |
|   2 | Beş görev CRUD işlemi                       | `POST /tasks`, `GET /tasks`, `GET/PUT/DELETE /tasks/{id}`. Testler kimliği, içeriği, `Location`, 204 ve silme sonrası 404'ü sınar                         |
|   3 | Uygun rota yapısı                           | [Kaynak rotaları](../src/routes/), [API tasarımı](api-design.md)                                                                                          |
|   4 | Metot, yol ve zaman günlüğü                 | [Pino middleware](../src/middlewares/request-log.js), [günlük testi](../tests/integration/reliability.test.js)                                            |
|   5 | Bir veya iki sayfalık tanıtım               | [Bir sayfa A4 PDF](Backend-Gelistirme-Proje-Envanteri.pdf), [Markdown kaynağı](Backend-Gelistirme-Proje-Envanteri.md), Poppler ve görsel kontrol          |
|   6 | Kurulum ve çalıştırma README'si             | [Türkçe README](../README.tr.md), [İngilizce README](../README.md), temiz klon doğrulaması için [test raporu](test-report.md)                             |
|   7 | Beş gerçek Postman ekran görüntüsü          | [Görsel kanıtlar ve eşleştirme](screenshots/README.md)                                                                                                    |
|   8 | Tam kaynak, `package.json` ve kilit dosyası | [Kaynak](../src/), [paket](../package.json), [kilit dosyası](../package-lock.json), `npm ci`                                                              |
|   9 | Gereksinim, veri modeli ve API tasarımı     | [Geliştirme planı](development-plan.md), [veri modeli](data-model.md), [API tasarımı](api-design.md), [OpenAPI doğrulama](../scripts/validate-openapi.js) |
|  10 | Açık depoya hazırlanmış çalışma             | [Teslim listesi](submission-checklist.md). GitHub'da yayımlama ve Google Form teslimi kullanıcı işlemi bekler                                             |

## Resmî isteğe bağlı maddeler

| Gereksinim                 | Uç nokta veya belge                          | Doğrulama                                                                             |
| -------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------- |
| Durum filtresi             | `GET /tasks?status=completed`                | [Görev sorguları](../tests/integration/task-queries.test.js)                          |
| Öncelik filtresi           | `GET /tasks?priority=high`                   | [Görev sorguları](../tests/integration/task-queries.test.js)                          |
| Kelime arama               | `GET /tasks/search?keyword=backend`          | Başlık, açıklama ve harf duyarsız arama                                               |
| Atanan çalışana göre liste | `GET /tasks/assignee/musa`                   | [Ad eşleşmesi ve belirsizlik](../tests/integration/relationships.test.js)             |
| Sayfalama                  | `GET /tasks?page=1&limit=10`                 | [Kararlı sayfalar, toplamlar ve boş sayfa](../tests/integration/task-queries.test.js) |
| Sıralama                   | `GET /tasks?sort=createdAt`                  | [Artan, azalan ve eşit değerler](../tests/integration/task-queries.test.js)           |
| Doğrulama middleware       | [Zod sınırı](../src/middlewares/validate.js) | [Gövde, sorgu ve HTTP hata testleri](../tests/integration/reliability.test.js)        |
| Tamamlanan görev raporu    | `GET /reports/completed`                     | [Kalıcı rapor testi](../tests/integration/reports.test.js)                            |
| Bekleyen görev raporu      | `GET /reports/pending`                       | `pending` sayfası ve `in_progress` ayrımı                                             |
| Genel sistem özeti         | `GET /reports/summary`                       | Duruma ve önceliğe göre toplamlar, proje ve çalışan sayıları                          |
| Kapsamlı API belgesi       | [OpenAPI 3.1](openapi.yaml), `/api-docs`     | [Şema ve Swagger testleri](../tests/integration/docs.test.js)                         |
| Yazılı test senaryoları    | [Senaryolar](test-scenarios.md)              | [Gerçek test ve kapsam sonuçları](test-report.md)                                     |
| API kullanım kılavuzu      | [Kullanım kılavuzu](api-usage-guide.md)      | Postman ve Swagger üzerinden gerçek isteklerle kontrol                                |

## Analiz ve tasarım

[Geliştirme planı](development-plan.md), [mimari](architecture.md), [veri modeli ve ER diyagramı](data-model.md), [API tasarımı](api-design.md), [güvenlik](security.md) ve [test raporu](test-report.md).

## Son teslim denetimi

6 Aralık 2026'da temiz Windows klonunda kurulum, migration, seed, HTTP çalıştırması ve 44 otomatik test doğrulandı. OpenAPI'deki 36 işlemin örnek yanıtları gerçek isteklere karşı kontrol edildi. Postman CLI 40 istekte 171 doğrulamayı geçti. [Chrome Swagger görüntüsü](images/swagger-ui-chrome.png), tek sayfalık A4 PDF ve altı Postman görüntüsü değerlendirici bağlantılarından erişilebilir. [Test raporu](test-report.md) kapsamı ve gözlenen sonuçları gösterir.

Açık GitHub depo URL'si ve Google Form teslimi kullanıcı işlemi bekler. Docker ve uzak GitHub Actions çalıştırmaları için doğrulama sonucu bulunmuyor.

## Portföy kapsamı

Çalışan/proje CRUD, atama, aktivite geçmişi, iş yükü ve proje raporları [ilişki](../tests/integration/relationships.test.js) ve [rapor](../tests/integration/reports.test.js) testleriyle eşleştirilmiştir. Kalıcı SQLite, demo seed, standart HTTP hataları ve dosya kilidi davranışı [kalıcılık ve HTTP testlerinde](../tests/integration/reliability.test.js) sınanır. Docker ve GitHub Actions durumları [test raporunda](test-report.md) ayrı gösterilir.
