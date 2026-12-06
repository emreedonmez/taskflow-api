# API tasarımı

Kök URL yerel çalıştırmada `http://127.0.0.1:3000` olur. Kaynak kimlikleri UUID'dir. Beş zorunlu görev yolu ödevdeki adlarla sunulur.

| Yöntem | Yol          | Başarı               |
| ------ | ------------ | -------------------- |
| POST   | `/tasks`     | 201 ve `Location`    |
| GET    | `/tasks`     | 200 ve sayfalı liste |
| GET    | `/tasks/:id` | 200                  |
| PUT    | `/tasks/:id` | 200                  |
| DELETE | `/tasks/:id` | 204                  |

Tek kaynak `{ success, data }`, listeler `{ success, data, meta }` kullanır. Hatalar `{ success, error: { code, message, details }, requestId }` döndürür. Her yanıt `X-Request-Id` içerir. Liste metası `page`, `limit`, `total` ve `totalPages` alanlarından oluşur. Boş listede `totalPages` sıfırdır.

POST ve PUT aynı düzenlenebilir alanları kabul eder. PUT istemcinin gönderdiği tam temsili uygular ve atlanan alanlara varsayılan değerlerini verir. PATCH yalnızca gönderilen alanlara dokunur ve en az bir alan gerektirir. Boş açıklama kabul edilir. UUID, oluşturulma, güncellenme ve tamamlanma damgaları sunucu tarafından üretilir. Son tarih, proje ve atama `null` ile temizlenebilir.

Serbest metin alanları geçerli Unicode gerektirir. Eşlenmemiş vekil kod birimleri ve `U+0000` doğrulama hatası döndürür.

Başarısız alan doğrulaması 400, bulunmayan kaynak 404, ilişkisel veya iş kuralı çakışması 409, fazla büyük JSON 413, desteklenmeyen gövde biçimi 415, beklenmeyen hata 500 ve erişilemeyen veritabanı 503 üretir. 204 yanıtının gövdesi boştur.

Tam makine sözleşmesi [OpenAPI belgesinde](openapi.yaml), örnek akışlar [kullanım kılavuzunda](api-usage-guide.md) yer alır.
