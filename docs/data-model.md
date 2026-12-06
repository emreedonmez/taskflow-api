# Veri modeli

```mermaid
erDiagram
    EMPLOYEES o|--o{ TASKS : atanir
    PROJECTS o|--o{ TASKS : icerir
    TASKS ||--o{ TASK_ACTIVITY : kaydeder
    EMPLOYEES {
        string id PK
        string first_name
        string last_name
        string email UK
        string department
        string job_title
        boolean is_active
        string created_at
        string updated_at
    }
    PROJECTS {
        string id PK
        string name
        string description
        string status
        string start_date
        string due_date
        string created_at
        string updated_at
    }
    TASKS {
        string id PK
        string title
        string description
        string status
        string priority
        string project_id FK
        string assignee_id FK
        string due_date
        string completed_at
        string created_at
        string updated_at
    }
    TASK_ACTIVITY {
        string id PK
        string task_id FK
        string action
        string previous_value
        string new_value
        string created_at
    }
```

Kimlikler UUID'dir. SQLite, yabancı anahtarları her bağlantıda uygular. Çalışan e-postası küçük harfe dönüştürülerek benzersiz saklanır. Durum, öncelik, aktiflik, tarih sıralaması, zorunlu alanlar ve tamamlanma zamanı SQLite kısıtlarıyla korunur. İsteğe bağlı ilişkiler ve tarihler `NULL` olabilir.

Görevdeki çalışan ve proje ilişkileri `ON DELETE RESTRICT` kullanır. Görev silinince ilişkili aktivite satırları `ON DELETE CASCADE` ile silinir. Aktivite geçmişi kullanıcıya durum, öncelik ve atama değişikliklerini gösterir. Atama değerleri çalışan UUID'sidir. Görev oluşturulduğunda ilk durum ve öncelik ile varsa ilk atama kaydedilir. Kayıtlar ekleme ve güncelleme işlemleriyle birlikte yazılır.

UTC zaman damgaları milisaniye ve `Z` ile saklanır. Bir tarih tek başına gönderildiğinde proje başlangıcı için UTC gün başı, son tarih için UTC gün sonu kullanılır. Vadesi geçmiş görev, son tarihi değerlendirme anından önce olan `pending` veya `in_progress` görevdir.

Durum, öncelik, proje, çalışan, son tarih ve aktivite sırası için filtreleri destekleyen indeksler vardır. `schema_migrations` ve `seed_runs` şema ve demo yükleme kayıtlarını tutar.
