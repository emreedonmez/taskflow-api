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

1. Göndermeden önce [Postman görüntülerini](screenshots/README.md), [test raporunu](test-report.md) ve `git status --short` çıktısını kontrol edin. Kaynak ağacında demo SQLite veritabanı, `.env`, kimlik bilgisi veya günlük bulunmamalıdır.
2. GitHub hesabınızda teslim edeceğiniz **public** `taskflow-api` deposunu oluşturun ya da var olan yetkili depoyu seçin. Yeni boş depo açıyorsanız README veya başka bir başlangıç commit'i eklemeyin.
3. GitHub'da **Code → HTTPS** altındaki klonlama adresini kopyalayın. [İngilizce README](../README.md) ve [Türkçe README](../README.tr.md) içindeki `git clone` komutlarında `GITHUB_REPOSITORY_URL` yerine bu adresi yazın. Her iki dosyadan geçici yer tutucu açıklamasını kaldırıp değişiklikleri commit edin.
4. Boş depo için `git remote add origin "GITHUB_REPOSITORY_URL"` komutunda aynı adresi kullanın. Ardından `git push -u origin main` ile gönderin. Mevcut bir uzak depo veya korumalı dal varsa onun dal ve PR kurallarını izleyin.
5. GitHub **Actions** sekmesinde Windows ve Linux işlerini inceleyin. Bağlantıyı oturum kapalı bir tarayıcıda açıp README, PDF ve beş zorunlu Postman kanıtının erişilebilirliğini kontrol edin.
6. Kurumun paylaştığı Google Form'a tek bir açık GitHub depo URL'si gönderin. Formun teslim onayını saklayın.

Uzak depo, çalışmış CI kaydı ve Google Form onayı henüz yok. Docker çalışma zamanı bu makinede bulunmadığı için isteğe bağlı konteyner doğrulaması yapılamadı. Ölçülen sonuçlar [test raporundadır](test-report.md).
