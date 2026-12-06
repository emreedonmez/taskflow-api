# Test ve doğrulama raporu

Son teslim denetimi 6 Aralık 2026'da Windows üzerinde Node.js 24.19.0, npm 12.2.0, SQLite 3.53.3 ve Git 2.55.0.windows.5 ile yapıldı. İşlevsel kontroller `e3f024b` commit'inden alınan temiz klonda çalıştırıldı. Otomatik testler ayrı SQLite veritabanları, canlı API kontrolleri ise klona özel bir SQLite dosyası kullandı.

## Denetimde bulunan sorunlar

- SQLite işlemi kendisi geri aldığında ikinci `ROLLBACK` asıl hatayı gizliyordu. Artık yalnızca işlem etkinse geri alma çağrısı yapılıyor. Regresyon testi özgün SQLite hatasının ve boş tablo durumunun korunduğunu doğruluyor.
- Eşlenmemiş UTF-16 kod birimi içeren metinler kabul edilebiliyor, yazma yanıtı ile SQLite'tan okunan değer farklı olabiliyordu. Serbest metin doğrulaması bu girişlerde 400 döndürüyor. Regresyon testi geçerli Unicode metnin de SQLite'tan aynı biçimde okunduğunu doğruluyor.
- OpenAPI'de görev durumu, proje oluşturma ve proje güncelleme işlemlerinde yer alan dört gereksiz 409 tanımı kaldırıldı. İlişkisel çakışma üreten işlemlerde 409 belgelenmeye devam ediyor.

## Otomatik testler ve kapsam

Başlangıçta 42 test geçti. İki yeni regresyon testi düzeltmeler öncesinde başarısız oldu. Düzeltmelerden sonra `npm test` ve `npm run check` ile 7 Vitest dosyasındaki 44 test geçti. `src/**/*.js` kapsamı V8 ile ölçüldü. Gerçek `npm start` oturumu ayrı süreçte doğrulandı.

| Ölçüm |  Sonuç | Ölçülen öğe | Hedef |
| ----- | -----: | ----------: | ----: |
| İfade | %93,92 |   448 / 477 |   %85 |
| Satır | %94,20 |   423 / 449 |   %85 |
| İşlev | %97,43 |   152 / 156 |   %80 |
| Dal   | %94,97 |   189 / 199 |   %75 |

## Temiz kurulum ve kalıcılık

- `git clone --no-local` sonrasında `npm ci` tamamlandı. `npm run db:migrate` başlangıç şemasını uyguladı. `npm run db:seed` 6 kurgusal çalışan, 4 proje ve 24 görev ekledi. İkinci çağrı aynı demo verisini yeniden eklemedi.
- `npm start` sonrasında `/health` 200 ve `database: available` döndürdü. Demo sistem raporu 24 görev, 8 tamamlanan görev, 4 vadesi geçmiş görev, 2 aktif proje ve 5 aktif çalışan gösterdi. Tamamlanma oranı %33,33'tü.
- Kalıcılık testi SQLite dosyasını kapatıp açtı ve görev ile geçmişini yeniden okudu. Yazma kilidi testi 503 ve kilit bırakıldıktan sonra başarılı tekrar gözledi.

## Postman ve masaüstü kanıtı

Postman CLI 1.97.2, temiz klonda `npm run test:postman` ile gerçek HTTP dinleyicisine 40 istek gönderdi. 171 doğrulamanın tamamı geçti. Koleksiyon kendi deneme kayıtlarını sildi ve örnek verinin toplamları korundu. Geliştirme sırasında Postman Desktop 12.39.6 ile çekilen [altı ekran görüntüsünün](screenshots/README.md) Git içerik kimlikleri karşılaştırıldı ve eşleşti.

## OpenAPI ve tarayıcı

`npm run docs:validate` OpenAPI 3.1.0 dosyasındaki 36 işlemi doğruladı. Ayrıca temiz klonun HTTP sunucusuna gönderilen 43 istekte 36 işlemin tamamı denendi. Durum kodları, medya türleri, yanıt şemaları, istek kimlikleri ve 201 yanıtlarındaki `Location` başlıkları karşılaştırıldı.

Chrome 158.0.8127.108 üzerinde Swagger UI 36 işlemi yükledi. **Try it out → Execute** ile `/health` 200 döndürdü. Tarayıcı konsolunda hata gözlenmedi. [Swagger UI ekran görüntüsü](images/swagger-ui-chrome.png) iki README'de yer alıyor.

## Kalite ve güvenlik

ESLint ve Prettier kontrolleri geçti. `npm audit --audit-level=low` raporunda 0 bilinen npm bağımlılık açığı bildirildi. Bileşik filtreler, bağlı SQL parametreleri, sıralama alanı doğrulaması, yabancı anahtarlar, gövde sınırı, Helmet, standart hata yanıtı ve istek günlüğü denetlendi. Takip edilen dosyalar ve erişilebilir Git geçmişi tarandı. `node_modules`, `coverage`, `.env`, SQLite veritabanı, günlük dosyası veya tanınan kimlik bilgisi biçimi bulunmadı.

`actionlint` 1.7.12, GitHub Actions iş akışını yerelde doğruladı. `checkout` ve `setup-node` için sabitlenmiş commit'ler, resmî GitHub depolarındaki bildirilen etiketlerle eşleşti. [Uzak depo](https://github.com/emreedonmez/taskflow-api) denetim sırasında açıktı, dal içermiyordu ve GitHub Actions API'si sıfır çalıştırma bildiriyordu.

## Teslim belgeleri ve doğrulama sınırları

Tanıtım PDF'si Poppler ile tek A4 sayfa olarak yeniden ölçüldü. PDF, kaynak Markdown ve resmî Postman kanıtları önceki teslimdeki Git içerikleriyle eşleşti. Türkçe ve İngilizce README dosyalarındaki 33 göreli bağlantı, takip edilen hedeflere göre kontrol edildi.

| Alan                                         | Durum                      | Kanıt veya engel                                                                     |
| -------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------ |
| Yerel Windows çalıştırması                   | VERIFIED                   | Temiz kurulum, gerçek HTTP çalıştırması ve 44 otomatik test                          |
| Postman Desktop kanıtı                       | VERIFIED                   | Beş zorunlu ve bir ek gerçek görüntü                                                 |
| Docker çalıştırması                          | IMPLEMENTED BUT UNVERIFIED | Docker çalışma zamanı bulunamadı. İmaj yapılandırması ve çalıştırma komutları depoda |
| Uzak Windows ve Linux CI                     | IMPLEMENTED BUT UNVERIFIED | Yerel `actionlint` kontrolü geçti. İlk uzak CI çalıştırması bekleniyor               |
| Açık GitHub deposuna gönderim ve Google Form | MANUAL ACTION REQUIRED     | [Teslim adımları](submission-checklist.md)                                           |
