# TaskFlow

Görev ve Proje Yönetim Sistemi API Geliştirme Projesi

**Katılımcı** Emre Dönmez
**Kurum** TNC Group – Software Persona Yazılım / Kariyer Merkezi
**Program** 20. Dönem, iki aylık gönüllü staj
**Eğitim ve çalışma** Node.js Backend Programlama, Backend Geliştirme Proje Envanteri (Proje 1/4)

## Projenin amacı

TaskFlow, yazılım ekiplerinin görevleri, bu görevlerin hangi projeye ve çalışana bağlı olduğunu ve tamamlanma durumunu tek bir API üzerinden izlemesini sağlar. Öncelik ve son tarih bilgisi, yapılacak işin sırasını belirlemek için kullanılır.

## Gerçek hayat senaryosu

Bir ekip lideri müşteri portalı için yeni bir görev açar, önceliğini yüksek olarak belirler ve platform ekibindeki bir çalışana atar. Çalışan görev durumunu ilerletir. Lider bekleyen ve vadesi geçmiş görevleri görüntüler, çalışan iş yükünü ve projenin tamamlanma oranını takip eder.

## Uygulanan özellikler

API beş temel görev işlemini, kısmi güncellemeyi, atamayı, durum ve öncelik filtrelerini, kelime aramasını, sıralamayı ve sayfalamayı sunar. Çalışanlar ve projeler ayrı kaynaklar olarak yönetilir. Durum, öncelik ve atama değişiklikleri görev geçmişine yazılır. Tamamlanan ve bekleyen görevler, sistem özeti, iş yükü ve proje ilerlemesi veritabanındaki kayıtlardan hesaplanır.

## Teknolojiler ve mimari

Node.js ve Express HTTP katmanını, SQLite kalıcı veriyi sağlar. Zod girdileri doğrular. Pino her isteğin metodunu, rotasını, UTC zamanını, durum kodunu ve süresini kaydeder. Katmanlı monolitte servisler iş kurallarını, depolar parametreli sorguları yürütür. Görev değişikliği ve bağlı aktivite kayıtları tek veritabanı işlemi içinde yazılır. Swagger UI, OpenAPI 3.1 sözleşmesi üzerinden etkileşimli deneme sunar.

## Test ve doğrulama

Vitest ve Supertest ile görev işlemleri, doğrulama hataları, ilişki kuralları, veri kalıcılığı, geçmiş ve raporlar yalıtılmış SQLite veritabanlarında sınanır. Postman koleksiyonu zorunlu beş işlemi ve silme sonrası 404 kontrolünü gösterir. Kurulum, teste başlama ve örnek istekler Türkçe README ile kullanım kılavuzunda yer alır.

## Kapsam ve sınırlamalar

Uygulama yerel kullanım ve güvenilen geliştirme ortamları içindir. Kimlik doğrulama ve yetkilendirme proje kapsamı dışındadır. İnternete açılmadan önce erişim kontrolü eklenmelidir. SQLite ve tek süreçli çalışma, küçük ekip demosu ve yerel değerlendirme için seçilmiştir.
