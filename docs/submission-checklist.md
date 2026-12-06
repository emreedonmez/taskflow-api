# Teslim kontrol listesi

**Program** TNC Group – Software Persona Yazılım / Kariyer Merkezi, 20. Dönem

**Son teslim** 14 Aralık 2026, 23.59, Europe/Istanbul

## Yerelde doğrulananlar

- [x] Beş zorunlu görev işlemi, Express yönlendirmesi ve istek günlüğü.
- [x] İngilizce ve Türkçe README, kaynak kodu, `package.json` ve `package-lock.json`.
- [x] Gereksinim izlenebilirliği, veri modeli, OpenAPI, test senaryoları ve kullanım kılavuzu.
- [x] Tek sayfalık A4 Türkçe tanıtım PDF'si ve düzenlenebilir Markdown kaynağı.
- [x] Postman koleksiyonu, yerel ortamı ve gerçek CLI çalıştırması.
- [x] Beş zorunlu Postman Desktop görseli ve silme sonrası 404 için ek görsel.
- [x] İki README'de değerlendirme bağlantıları, GitHub indirme ve klonlama adımları ve gerçek Chrome Swagger UI görüntüsü.
- [x] Temiz klonda `npm ci`, veritabanı kurulumu ve sunucu açılışı. 44 otomatik test ile 171 Postman doğrulaması geçti.
- [x] README bağlantıları, Git'in takip ettiği dosyalar ve yerel GitHub Actions yapılandırması denetlendi.

## GitHub ve form

Denetim sırasında [açık GitHub deposu](https://github.com/emreedonmez/taskflow-api) erişilebilirdi ve dal içermiyordu. Yerel `origin` adresi ve iki README'deki klonlama komutları bu depoyu gösteriyor.

1. [Postman görüntülerini](screenshots/README.md), [test raporunu](test-report.md) ve `git status --short` çıktısını kontrol edin.
2. Depo kökünde `git push -u origin main` çalıştırın.
3. GitHub **Actions** sekmesinde Windows ve Linux işlerini inceleyin. Bağlantıyı oturum kapalı bir tarayıcıda açıp iki README'yi, PDF'yi ve beş zorunlu Postman kanıtını kontrol edin.
4. Kurumun paylaştığı Google Form'a tek bir açık GitHub depo URL'si gönderin. Formun teslim onayını saklayın.

İlk gönderim, uzak CI sonucu ve form onayı bekleniyor. Bu makinede Docker çalışma zamanı bulunmadığı için isteğe bağlı konteyner doğrulaması yapılamadı. Ölçülen sonuçlar [test raporundadır](test-report.md).
