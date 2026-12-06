# API kullanım kılavuzu

`npm ci` ve `npm start` sonrasında varsayılan adres `http://127.0.0.1:3000` olur. Yazma isteklerinde `Content-Type: application/json` gönderin. Kaynak kimliklerini `data.id` alanından, oluşturulan kaynağın adresini `Location` başlığından alın. Başarı ve hata yanıtlarında `X-Request-Id` başlığı vardır.

## Görev oluşturma ve güncelleme

```powershell
$api = 'http://127.0.0.1:3000'
$json = 'application/json'
$task = Invoke-RestMethod -Uri "$api/tasks" -Method Post -ContentType $json `
  -Body (@{ title = 'Add API tests'; priority = 'high'; dueDate = '2026-12-14' } | ConvertTo-Json)
$taskId = $task.data.id
Invoke-RestMethod -Uri "$api/tasks/$taskId"
Invoke-RestMethod -Uri "$api/tasks/$taskId/status" -Method Patch -ContentType $json `
  -Body (@{ status = 'completed' } | ConvertTo-Json)
Invoke-RestMethod -Uri "$api/tasks/$taskId/history"
```

Görev yazma alanları `title`, `description`, `status`, `priority`, `projectId`, `assigneeId` veya `assignee` ve `dueDate` alanlarıdır. POST ve PUT için `title` gerekir. Diğer alanlar atlandığında açıklama boş, durum `pending`, öncelik `medium` ve ilişkiler ile son tarih `null` olur. PUT bu varsayılanları yeniden uygular. PATCH mevcut alanları korur ve yalnızca gönderilenleri değiştirir. `completedAt` sunucu tarafından ayarlanır. Tamamlanan bir görevi `pending` ya da `in_progress` durumuna almak bu alanı temizler.

Bir çalışan kaydı oluşturup `assigneeId` ile atama yapın. Alternatif `assignee` alanı, çalışan adının veya ad-soyadının harf duyarsız tam eşleşmesini arar. Birden çok eşleşme 409, eşleşme bulunamaması 404 döndürür. `assigneeId: null` atamayı kaldırır. `projectId: null` görevi projeden ayırır. Görev yanıtında çalışan UUID'si ve varsa `assignee` nesnesindeki ad ile soyad bulunur.

## Çalışan ve proje yaşam döngüsü

Çalışanda `firstName`, `lastName`, `email`, `department`, `jobTitle` ve `isActive` düzenlenebilir. POST ve PUT için ilk beş alan zorunludur. `isActive` atlanırsa POST ve PUT'ta `true` kullanılır. Çalışanı kısmi güncellemeyle pasife almak mevcut görev atamalarını korur. Bu görevler görüntülenip düzenlenebilir ve çalışandan alınabilir. Pasif bir çalışana yeni bir atama yapılırsa 409 döner.

Projede `name`, `description`, `status`, `startDate` ve `dueDate` düzenlenebilir. POST ve PUT'ta `name` zorunludur. Varsayılan durum `planned`, açıklama boş, tarihler `null` değerindedir. Tek tarih olarak gönderilen başlangıç UTC gün başıdır. İki tarih de verilmişse bitiş, başlangıca eşit veya ondan sonra olmalıdır. Arşivlenen projede mevcut görevler kalır ve düzenlenebilir. Arşivlenen projeye görev bağlamaya çalışmak 409 döndürür.

Çalışan veya proje silinmeden önce ilişkili görevleri yeniden atayın, bağlantıyı kaldırın ya da görevleri silin. İş yükü ve proje raporları, sıfır görevli kaynakları, pasif çalışanları ve arşivlenen projeleri de listeler.

## Filtreler ve sıralama

```text
GET /tasks?status=pending&priority=high&page=1&limit=10
GET /tasks/search?keyword=backend&sort=createdAt&order=desc
GET /tasks/assignee/musa
GET /tasks?dueAfter=2026-12-01&dueBefore=2026-12-14
GET /tasks?overdue=true
```

İsteğe bağlı filtreler `status`, `priority`, `projectId`, `assigneeId`, `keyword`, `dueAfter`, `dueBefore` ve `overdue` alanlarıdır. Birden fazla filtre aynı anda uygulanır. `keyword`, başlıkta ve açıklamada büyük/küçük harf duyarsız, gerçek karakter eşleşmesi arar. Tarih sınırları dahildir. Tek tarih verilirse `dueAfter` UTC gün başından, `dueBefore` UTC gün sonundan değerlendirilir. Yazma isteklerinde tek tarih ile verilen son gün UTC gün sonudur. Saatli girişler `Z` veya `+03:00` gibi bir saat dilimi ofseti gerektirir.

Sayfa 1 ve sayfa boyutu 20 varsayılandır. Sayfa boyutu 1–100 arası olabilir. Boş sayfa 200 ve boş `data` dizisi döndürür. `sort` alanları `createdAt`, `updatedAt`, `dueDate`, `completedAt`, `title`, `status` ve `priority` olarak tanımlanır. Varsayılan sıra `createdAt` azalandır. Öncelik artan sırada `low`, `medium`, `high`, `urgent` şeklindedir. Boş tarih alanları sonda kalır ve birincil sıralaması eşit olan kayıtlar UUID artan sırada gösterilir.

## Uç nokta dizini

| Yöntem                  | Yol                                                          | Kullanım                                        |
| ----------------------- | ------------------------------------------------------------ | ----------------------------------------------- |
| POST, GET               | `/tasks`                                                     | Görev oluşturma ve listeleme                    |
| GET, PUT, PATCH, DELETE | `/tasks/{id}`                                                | Ayrıntı, tam değişim, kısmi güncelleme ve silme |
| GET                     | `/tasks/search`                                              | `keyword` ile arama                             |
| GET                     | `/tasks/assignee/{name}`                                     | Atanan çalışanın adıyla görevleri listeleme     |
| PATCH                   | `/tasks/{id}/status`                                         | Durum değişimi                                  |
| PATCH                   | `/tasks/{id}/assignee`                                       | Atama veya atamayı kaldırma                     |
| GET                     | `/tasks/{id}/history`                                        | Sayfalı aktivite geçmişi                        |
| POST, GET               | `/employees`                                                 | Çalışan oluşturma ve listeleme                  |
| GET, PUT, PATCH, DELETE | `/employees/{id}`                                            | Çalışan ayrıntısı, güncelleme ve silme          |
| GET                     | `/employees/{id}/tasks`                                      | Çalışanın görevleri                             |
| POST, GET               | `/projects`                                                  | Proje oluşturma ve listeleme                    |
| GET, PUT, PATCH, DELETE | `/projects/{id}`                                             | Proje ayrıntısı, güncelleme ve silme            |
| GET                     | `/projects/{id}/tasks`, `/projects/{id}/summary`             | Proje görevleri ve ilerleme özeti               |
| GET                     | `/reports/completed`, `/reports/pending`, `/reports/overdue` | Sayfalı görev raporları                         |
| GET                     | `/reports/summary`, `/reports/workload`, `/reports/projects` | Sistem, çalışan ve proje toplamları             |
| GET                     | `/health`, `/api-docs`, `/openapi.json`                      | Sağlık, Swagger UI, OpenAPI sözleşmesi          |

Bekleyen görev, `pending` durumundaki görevdir. Vadesi geçmiş görev, son tarihi geçmiş `pending` veya `in_progress` görevdir. Tamamlanma oranı yüzde olarak, en fazla iki ondalıkla döner. İlgili görev sayısı sıfırsa oran sıfırdır.

## Hata örneği

`GET /tasks/gecersiz-kimlik`, HTTP 400 döndürür. Hata ayrıntılarında `location`, `path` ve mesaj bulunur. UUID biçimi doğru olup kayıt yoksa HTTP 404 döner. Çalışana veya projeye bağlı görev varken silme denenirse 409 döner. Kesin alanlar, HTTP durumları ve örnek yanıtlar [OpenAPI belgesinde](openapi.yaml) yer alır.
