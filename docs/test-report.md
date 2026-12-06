# Test ve doğrulama raporu

Doğrulama 6 Aralık 2026'da Windows üzerinde Node.js 24.19.0, npm 12.2.0, SQLite 3.53.3 ve Git 2.55.0.windows.5 ile yapıldı. Otomatik testler ayrı SQLite veritabanları kullandı. Kurulum ve migration ayrıca çalışma dizininden ayrı bir Git klonunda çalıştırıldı.

## Otomatik testler ve kapsam

`npm run check` ile 7 Vitest test dosyasındaki 42 test geçti. `src/**/*.js` kapsamı V8 ile ölçüldü. Sunucu giriş dosyası gerçek `npm start` oturumunda çalıştırıldı ve dinleyiciye ait kontrol ayrı süreçte yapıldı. Bu süreç, Vitest kapsamına dahil değildir.

| Ölçüm |  Sonuç | Ölçülen öğe | Hedef |
| ----- | -----: | ----------: | ----: |
| İfade | %93,89 |   446 / 475 |   %85 |
| Satır | %94,19 |   422 / 448 |   %85 |
| İşlev | %97,43 |   152 / 156 |   %80 |
| Dal   | %94,87 |   185 / 195 |   %75 |

## Temiz kurulum ve kalıcılık

- `git clone --no-local` sonrasında `npm ci` tamamlandı. `npm run db:migrate` başlangıç şemasını uyguladı. `npm run db:seed` 6 kurgusal çalışan, 4 proje ve 24 görev ekledi. İkinci çağrı aynı demo verisini yeniden eklemedi.
- `npm start` sonrasında `/health` 200 ve `database: available` döndürdü. Demo sistem raporu 24 görev, 8 tamamlanan görev, 4 vadesi geçmiş görev, 2 aktif proje ve 5 aktif çalışan gösterdi. Tamamlanma oranı %33,33'tü.
- Kalıcılık testi SQLite dosyasını kapatıp açtı ve görev ile geçmişini yeniden okudu. Yazma kilidi testi 503 ve kilit bırakıldıktan sonra başarılı tekrar gözledi. Geçici Postman sunucusu `SIGINT` aldığında Pino kapanış olayını kaydetti.

## Postman ve masaüstü kanıtı

Postman CLI 1.97.2, `npm run test:postman` ile gerçek HTTP dinleyicisine 40 istek gönderdi. 171 doğrulamanın tamamı geçti. Koleksiyon kendi deneme kayıtlarını sildi ve örnek verinin toplamları korundu. Beş zorunlu görev işlemi Postman Desktop 12.39.6 üzerinden ayrıca çalıştırıldı. Silinen görevin 404 döndürdüğü de görüntülendi. [Altı ekran görüntüsü](screenshots/README.md) aynı geçici görev akışından alınmıştır.

## OpenAPI ve tarayıcı

`npm run docs:validate` OpenAPI 3.1.0 dosyasındaki 36 işlemi doğruladı. Chrome 158.0.8127.108 üzerinde Swagger UI 36 işlemi yükledi. Arayüzden **Try it out → Execute** ile gönderilen sağlık isteği 200 ve kullanılabilir SQLite yanıtı döndürdü. Tarayıcı konsolunda hata gözlenmedi.

## Kalite ve güvenlik

ESLint ve Prettier kontrolleri geçti. `npm audit --audit-level=low` raporunda 0 bilinen npm bağımlılık açığı bildirildi. Bileşik filtreler, bağlı parametrelerle özel karakter araması, sıralama alanı doğrulaması, yabancı anahtarlar, gövde sınırı, Helmet, standart hata yanıtı ve istek günlüğü otomatik testlerde sınandı. Git izleme listesi üzerinden `.env`, SQLite, günlük ve `node_modules` dosyaları kontrol edildi.

## Teslim belgeleri ve doğrulama sınırları

Tanıtım PDF'si Poppler ile tek A4 sayfa olarak ölçüldü. Sayfanın çıktısı görsel olarak incelendi ve metin çıkarımında Türkçe karakterler doğrulandı. Dosya, ReportLab ve sistem yazı tipleriyle `python scripts/render-introduction.py` komutuyla yeniden üretilebilir.

| Alan                              | Durum                      | Kanıt veya engel                                                                                                  |
| --------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Yerel Windows çalıştırması        | VERIFIED                   | Temiz kurulum, gerçek HTTP çalıştırması ve 42 otomatik test                                                       |
| Postman Desktop kanıtı            | VERIFIED                   | Beş zorunlu ve bir ek gerçek görüntü                                                                              |
| Docker çalıştırması               | IMPLEMENTED BUT UNVERIFIED | Docker çalışma zamanı bulunamadı. İmaj yapılandırması ve çalıştırma komutları depoda                              |
| Uzak Windows ve Linux CI          | IMPLEMENTED BUT UNVERIFIED | İş akışı hazır. Yayımlanmış depo ve çalıştırma kaydı yok. Yerel WSL dağıtımı eksik sanal disk nedeniyle başlamadı |
| Açık GitHub URL'si ve Google Form | MANUAL ACTION REQUIRED     | [Teslim adımları](submission-checklist.md)                                                                        |
