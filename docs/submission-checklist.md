# Teslim kontrol listesi

**Program** TNC Group – Software Persona Yazılım / Kariyer Merkezi, 20. Dönem

**Son teslim** 14 Aralık 2026, 23.59, Europe/Istanbul

## Önce yerel dosyaları gözden geçirin

- [x] Beş zorunlu görev işlemi, Express yönlendirmesi ve istek günlüğü.
- [x] İngilizce ve Türkçe README, kaynak kodu, `package.json` ve `package-lock.json`.
- [x] Gereksinim izlenebilirliği, veri modeli, OpenAPI, test senaryoları ve kullanım kılavuzu.
- [x] Tek sayfalık A4 Türkçe tanıtım PDF'si ve düzenlenebilir Markdown kaynağı.
- [x] Postman koleksiyonu, yerel ortamı ve gerçek CLI çalıştırması.
- [x] Beş zorunlu Postman Desktop görseli ve silme sonrası 404 için ek görsel.

## GitHub ve form

1. Göndermeden önce [Postman görüntülerini](screenshots/README.md), [test raporunu](test-report.md) ve `git status --short` çıktısını kontrol edin. Kaynak ağacında demo SQLite veritabanı, `.env`, kimlik bilgisi veya günlük bulunmamalıdır.
2. GitHub hesabınızda teslim edeceğiniz **public** `taskflow-api` deposunu oluşturun ya da var olan yetkili depoyu seçin. Yeni boş depo açıyorsanız README veya başka bir başlangıç commit'i eklemeyin.
3. Yerel depoda henüz `origin` yoksa GitHub'ın size verdiği HTTPS adresiyle `git remote add origin https://github.com/KULLANICI_ADI/taskflow-api.git` çalıştırın. Ardından `git push -u origin main` ile gönderin. Mevcut bir uzak depo veya korumalı dal varsa onun dal ve PR kurallarını izleyin.
4. GitHub **Actions** sekmesinde Windows ve Linux işlerini inceleyin. Bağlantıyı oturum kapalı bir tarayıcıda açıp README, PDF ve beş zorunlu Postman kanıtının erişilebilirliğini kontrol edin.
5. Kurumun paylaştığı Google Form'a tek bir açık GitHub depo URL'si gönderin. Formun teslim onayını saklayın.

Uzak depo yayını ve form gönderimi Emre tarafından tamamlanır. Yerel teknik sonuçlar [test raporundadır](test-report.md).
