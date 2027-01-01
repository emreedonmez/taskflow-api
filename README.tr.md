# TaskFlow API

[TaskFlow Teams’i aç](https://taskflow-teams.e-emreedonmez.workers.dev/) · [Ekip API sözleşmesi](docs/teams.md)

İki tarayıcıda denemek için bir pano oluştur. Kişisel anahtarını sakla. Ekip menüsünden düzenleyici daveti oluşturup ikinci tarayıcıda katıl. Bir kartı taşı ve ilk tarayıcıda yenile. Deneme panosu yedi gün sonra silinir. Yalnızca örnek veri kullan. Ekip sürümü aşağıdaki görev servisini ve SQLite veri katmanını kullanır.

Node.js, Express ve SQLite ile geliştirilen bu REST API görevleri, proje durumlarını ve çalışanların iş yükünü takip eder. Bir görevin durumu değiştiğinde hem görev hem de geçmiş kaydı aynı veritabanı işlemi içinde güncellenir.

[OpenAPI sözleşmesi](docs/openapi.yaml) · [Kullanım örnekleri](docs/api-usage-guide.md) · [Otomatik testler](tests/integration) · [English](README.md)

[Davet yenilemeyi bir arkadaşınla veya bellekte çalışan testle doğrula](docs/teams.md#check-an-invitation-with-a-teammate)

## Bir proje arşivlenirse ne olur?

| İşlem                                               | Beklenen sonuç                       |
| --------------------------------------------------- | ------------------------------------ |
| Etkin bir projeye görev ekle                        | `201 Created` ve yeni görevin adresi |
| Projeyi arşivle ve önceki görevin başlığını düzenle | `200 OK` ve aynı proje bağlantısı    |
| Arşivlenen projeye yeni görev ekle                  | `409 Conflict` ve `ARCHIVED_PROJECT` |

[İş kuralını](src/services/tasks.js) ve [ilişki testini](tests/integration/relationships.test.js) karşılaştır. Bu API yerelde çalışır. [TaskFlow Workspace](https://github.com/emreedonmez/taskflow-workspace) kendi verilerini tarayıcıda tutan bağımsız bir uygulamadır.

## Kurulum ve çalıştırma

Node.js **24.19.0 veya daha yeni bir 24.x sürümü**, npm 11 veya üstü ve klonlama için Git gerekir. `.nvmrc`, test edilen Node.js sürümünü belirtir. Windows PowerShell, `npm.ps1` çalıştırmayı engellerse komutlarda `npm` yerine `npm.cmd` yazın.

### GitHub'dan indirme veya klonlama

Kaynak kodunu indirmek için [GitHub deposunda](https://github.com/emreedonmez/taskflow-api) **Code → Download ZIP** seçeneğine tıklayın, arşivi açın ve çıkarılan klasörde bir terminal açın. Git ile klonlamak için aşağıdaki komutları çalıştırın.

```sh
git clone https://github.com/emreedonmez/taskflow-api.git
cd taskflow-api
```

### Kurulum ve başlatma

Deponun kökünde çalıştırın.

```sh
npm ci
npm run db:migrate
npm run db:seed
npm start
```

`npm run dev` kaynak dosyaları izleyerek sunucuyu yeniden başlatır. `npm start` değişiklikleri izlemeden başlar ve bekleyen migration dosyalarını uygular. İsteğe bağlı `npm run db:seed`, veritabanı başına bir kez 6 kurgusal çalışan, 4 proje ve 24 görev yükler. Demo verisi yalnızca bu komutla yüklenir.

Ayarları değiştirmek için `.env.example` dosyasını `.env` adıyla kopyalayın. İşletim sistemi ortam değişkenleri önceliklidir.

| Ayar            | Varsayılan               | Kullanım                                                      |
| --------------- | ------------------------ | ------------------------------------------------------------- |
| `HOST`          | `127.0.0.1`              | Dinleme adresi                                                |
| `PORT`          | `3000`                   | HTTP portu, 1–65535                                           |
| `DATABASE_PATH` | `./data/taskflow.sqlite` | SQLite dosyası veya geçici oturum için `:memory:`             |
| `LOG_LEVEL`     | `info`                   | Pino günlük seviyesi, `trace` ile `fatal` arası veya `silent` |

### İlk istekler

Sunucu çalışırken [Swagger UI](http://127.0.0.1:3000/api-docs) üzerinden istek gönderebilir ve [OpenAPI belgesini](http://127.0.0.1:3000/openapi.json) açabilirsiniz. Boş veritabanında görev oluşturmak için `title` yeterlidir.

```powershell
$base = 'http://127.0.0.1:3000'
Invoke-RestMethod -Uri "$base/health"
$task = Invoke-RestMethod -Uri "$base/tasks" -Method Post -ContentType 'application/json' `
  -Body (@{ title = 'Implement onboarding endpoint'; priority = 'high' } | ConvertTo-Json)
Invoke-RestMethod -Uri "$base/tasks/$($task.data.id)"
```

```bash
curl -fsS http://127.0.0.1:3000/tasks -H 'Content-Type: application/json' \
  --data '{"title":"Implement onboarding endpoint","priority":"high"}'
curl -fsS 'http://127.0.0.1:3000/tasks?status=pending&priority=high&page=1&limit=10'
```

| Yöntem | Yol           | İşlem                                       |
| ------ | ------------- | ------------------------------------------- |
| POST   | `/tasks`      | Görev oluşturur, 201 ve `Location` döndürür |
| GET    | `/tasks`      | Görevleri filtre ve sayfalama ile listeler  |
| GET    | `/tasks/{id}` | Görev ayrıntısını getirir                   |
| PUT    | `/tasks/{id}` | Düzenlenebilir görev bilgilerini değiştirir |
| DELETE | `/tasks/{id}` | Görevi ve geçmişini siler, 204 döndürür     |

Kısmi güncelleme, atama ve durum değiştirme, görev geçmişi, arama ve isme göre listeleme ayrıca sunulur. Çalışan ve proje kaynakları kendi görevlerini listeler. Raporlar tamamlanan, bekleyen ve vadesi geçen görevleri, sistem özetini, çalışan iş yükünü ve proje ilerlemesini gösterir. Tam liste ve örnekler [API kullanım kılavuzunda](docs/api-usage-guide.md) ve [OpenAPI sözleşmesinde](docs/openapi.yaml) bulunur.

### Swagger UI

Bu ekran görüntüsü, çalışan Swagger arayüzünde görev işlemleri açıkken Chrome'da alındı.

<img src="docs/images/swagger-ui-chrome.png" alt="Görev uç noktalarını gösteren TaskFlow Swagger UI ekranı" width="920">

## Mimari ve teknoloji

```mermaid
flowchart LR
    Istemci[İstemci] --> Rota[Express rota ve middleware]
    Rota --> Kontrolcu[Kontrolcü]
    Kontrolcu --> Servis[İş kuralları]
    Servis --> Sorgu[Depo ve sorgular]
    Sorgu --> SQLite[(SQLite)]
```

Express 5 istekleri yönlendirir ve Zod girdileri doğrular. Servisler atama, tarih ve aktivite kurallarını uygular. Veri erişimi `node:sqlite` modülü, parametreli SQL ve migration dosyalarına dayanır. Pino istek kimliğini, rota şablonunu, zamanı, durum kodunu ve süreyi kaydeder. Helmet güvenlik başlıklarını ayarlar. Kullanım belgeleri, API ile aynı adresteki Swagger UI üzerinden denenebilir.

| Yol                  | İçerik                                                         |
| -------------------- | -------------------------------------------------------------- |
| `src/`               | Uygulama, sunucu, yapılandırma, middleware ve kaynak modülleri |
| `database/`          | SQL migration dosyaları ve demo verisi                         |
| `tests/`             | Vitest birim testleri ve Supertest entegrasyon testleri        |
| `postman/`           | Koleksiyon ve yerel ortam dosyası                              |
| `docs/`              | Sözleşme, tasarım, doğrulama ve teslim belgeleri               |
| `.github/workflows/` | GitHub Actions Windows ve Linux iş akışı                       |

## Testler ve Postman

```sh
npm test
npm run test:coverage
npm run check
npm audit --audit-level=low
```

`npm run check` ESLint, Prettier, kapsam eşikli testler ve OpenAPI doğrulaması çalıştırır. Kapsam raporu `coverage/index.html` dosyasına yazılır. Yerelde görülen ve uzakta bekleyen sonuçlar [test raporunda](docs/test-report.md) yer alır.

Postman Desktop'ta [`postman/`](postman/) dizinindeki iki JSON dosyasını içe aktarın ve **TaskFlow Local** ortamını seçin. **01 - Mandatory CRUD Demonstration** klasöründeki beş isteği sırayla çalıştırın. Oluşturma isteği `taskId` değerini kaydeder. Ayrı doğrulama isteği silinen kaynağın 404 döndürdüğünü gösterir. [Kanıt kılavuzu](docs/screenshots/README.md) adımları ve görsel dosya adlarını içerir.

`npm run test:postman`, port 3000'de çalışan uygulamaya bütün koleksiyonu gönderir. İlk kullanımda sabitlenmiş Postman CLI sürümü indirilir. Koleksiyonda yazma ve silme istekleri bulunduğu için `:memory:` ile başlayan ayrı bir örnek veya yalnızca test için ayrılan bir veritabanı kullanın. Yerel dosyalarla çalıştırma Postman hesabı gerektirmez.

## Docker ile çalıştırma

Docker isteğe bağlıdır. Konteynerde çalışma yetkisi `node` kullanıcısıyla sınırlıdır. SQLite dosyaları isimli volume içinde kalır.

```sh
docker build -t taskflow-api .
docker run --rm --name taskflow -p 127.0.0.1:3000:3000 -v taskflow-data:/app/data taskflow-api
```

Ayrı bir terminalde `docker exec taskflow node scripts/database.js seed` çalıştırarak demo verisi ekleyebilirsiniz. Aynı volume, yeni konteyner çalıştırmalarında mevcut veriyi korur. Docker doğrulama durumu [test raporunda](docs/test-report.md) yer alır.

## Kapsam ve teslim belgeleri

TaskFlow yerel kullanım ve güvenilen geliştirme ortamları için tasarlandı. Kimlik doğrulama ve yetkilendirme proje kapsamı dışındadır. Yazma uçlarını güvenilmeyen ağlara açmadan önce erişim kontrolü eklenmelidir. SQLite ve arama sorguları yerel, küçük ölçekli kullanım hedefler. Görev silindiğinde bağlı aktivite kayıtları da silinir. Ayrıntılar [güvenlik](docs/security.md) ve [veri modeli](docs/data-model.md) belgelerindedir.

GitHub yayını ve form gönderimi adımları [teslim kontrol listesinde](docs/submission-checklist.md) yer alır.

## Staj kapsamı

TaskFlow, bir yazılım ekibinin işlerini görev ve proje bazında takip etmesini, çalışanlara görev atamasını ve ilerlemeyi raporlamasını sağlayan bir REST API'dir. Emre Dönmez tarafından TNC Group – Software Persona Yazılım / Kariyer Merkezi 20. Dönem, iki aylık gönüllü staj programının Backend Geliştirme Proje Envanteri kapsamındaki 1. proje olarak geliştirildi.

Beş görev işlemi, Express yönlendirmesi, istek günlüğü, dokümantasyon ve Postman gösterimi zorunlu kapsamı oluşturur. Durum ve öncelik filtreleri, arama, atanan çalışana göre listeleme, sayfalama, sıralama, doğrulama ve temel raporlar isteğe bağlı ödev maddeleridir. Çalışan ve proje yönetimi, iş yükü ve vadesi geçmiş görev raporları, görev geçmişi, kalıcı SQLite depolama ve otomatik kontroller projeyi genişletir.

## Değerlendirme bağlantıları

[Backend Geliştirme Proje Envanteri (PDF)](docs/Backend-Gelistirme-Proje-Envanteri.pdf) · [Türkçe README](README.tr.md) · [Postman ekran görüntüleri](docs/screenshots/README.md)

[OpenAPI dokümantasyonu](docs/openapi.yaml) · [Test ve doğrulama raporu](docs/test-report.md) · [Gereksinim izlenebilirliği](docs/requirements-traceability.md)

[English README](README.md)
