# Postman ekran görüntüleri

6 Aralık 2026'da Postman Desktop 12.39.6'nın Lightweight API Client arayüzüyle `127.0.0.1:3000` adresindeki TaskFlow örneğine gerçek HTTP istekleri gönderildi. Aynı geçici görev üzerinde oluşturma, listeleme, ayrıntı, değiştirme, silme ve silme sonrası kontrol sırasıyla yapıldı. Sunucu `DATABASE_PATH=:memory:` kullanıyordu. Görüntülerdeki kayıtlar deneme amaçlıdır.

| Kanıt                                                                | İstek                | Beklenen ve görülen sonuç                           |
| -------------------------------------------------------------------- | -------------------- | --------------------------------------------------- |
| [01-task-create-201.png](01-task-create-201.png)                     | `POST /tasks`        | Zorunlu. 201, gönderilen JSON ve oluşturulan görev  |
| [02-task-list-200.png](02-task-list-200.png)                         | `GET /tasks`         | Zorunlu. 200 ve oluşturulan görevin bulunduğu liste |
| [03-task-detail-200.png](03-task-detail-200.png)                     | `GET /tasks/{id}`    | Zorunlu. 200 ve aynı görevin ayrıntıları            |
| [04-task-update-200.png](04-task-update-200.png)                     | `PUT /tasks/{id}`    | Zorunlu. 200, değiştirilen başlık, durum ve öncelik |
| [05-task-delete-204.png](05-task-delete-204.png)                     | `DELETE /tasks/{id}` | Zorunlu. 204 ve boş yanıt gövdesi                   |
| [06-deletion-verification-404.png](06-deletion-verification-404.png) | `GET /tasks/{id}`    | Ek kanıt. 404 ve `TASK_NOT_FOUND`                   |

## Ekran görüntülerini yeniden alma

1. Depo kökünde `npm ci` çalıştırın. Ardından geçici sunucuyu başlatın. Başlangıç migration'ı otomatik uygular.

   ```powershell
   $env:DATABASE_PATH = ':memory:'
   npm.cmd start
   ```

2. Postman Desktop'ta **Import** ile [koleksiyonu](../../postman/TaskFlow.postman_collection.json) ve [yerel ortamı](../../postman/TaskFlow.local.postman_environment.json) içe aktarın. **TaskFlow Local** ortamını seçin. `baseUrl` değeri `http://127.0.0.1:3000` olmalıdır. Hesapsız Lightweight API Client kullanılacaksa aynı istekleri yeni sekmelerde yöntem, URL ve gövdeyle açın. POST yanıtındaki `data.id` değerini sonraki URL'lere yapıştırın.
3. **01 - Mandatory CRUD Demonstration** klasöründeki beş isteği sırayla açıp **Send** düğmesine basın. Koleksiyon, POST yanıtındaki `data.id` değerini `taskId` değişkenine yazar. POST ve PUT için istek tarafındaki **Body** sekmesini açık bırakın.
4. Her isteği aldıktan sonra HTTP yöntemi, istek URL'si, durum kodu ve varsa ilgili istek ve yanıt gövdeleri aynı görüntüde seçilirken ekran görüntüsünü alın. Beş görseli tablodaki adlarla kaydedin. DELETE için 204 ve boş yanıt bölümü görünmelidir.
5. **02 - Post-deletion Verification** klasöründeki GET isteğini gönderin. 404 ek kanıtını aynı yöntemle kaydedin.

Koleksiyonun tamamı ayrıca Postman CLI ile çalıştırıldı. Sonuçlar [test raporundadır](../test-report.md).
