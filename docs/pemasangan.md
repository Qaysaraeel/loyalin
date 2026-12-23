# Panduan pemasangan

## 1. Pasang database

Buat proyek kosong di [Supabase](https://supabase.com). Buka **SQL Editor**, lalu jalankan isi file dari `app/supabase` satu per satu dengan urutan ini:

1. `migrations/0001_schema.sql`
2. `migrations/0002_functions.sql`
3. `migrations/0003_delete_campaign.sql`
4. `seed.sql`

Supabase dapat menampilkan peringatan karena file tersebut memuat perintah `truncate` atau `delete`. Jalankan hanya pada proyek yang masih kosong.

## 2. Buat akun bisnis contoh

Di **Authentication > Users > Add user**, buat satu akun dengan **Auto Confirm User** aktif. Pastikan ini satu-satunya akun, karena langkah berikutnya menyambungkannya ke bisnis contoh Sore Coffee.

## 3. Aktifkan banyak bisnis

Jalankan tiga file berikut di **SQL Editor**:

1. `migrations/0004_many_businesses.sql`
2. `migrations/0005_signup.sql`
3. `migrations/0006_admin.sql`

Untuk mencoba pendaftaran bisnis, buka **Authentication > Sign In / Providers**. Nyalakan **Allow new users to sign up** dan matikan **Confirm email**. Pengaturan ini hanya untuk demo, karena siapa pun dapat mendaftar tanpa membuktikan emailnya.

## 4. Buat Super Admin

Buat akun lain di **Authentication > Users**, lalu jalankan perintah ini dengan email akun tersebut:

```sql
insert into private.platform_admins
select id from auth.users where email = 'EMAIL_ADMIN'
returning user_id;
```

Hasilnya harus satu baris. Akun ini masuk lewat halaman yang sama dan langsung diarahkan ke `/admin`.

## 5. Sambungkan aplikasi

Isi `app/.env.local`:

| Nama | Isi |
| --- | --- |
| `VITE_SUPABASE_URL` | Alamat proyek Supabase |
| `VITE_SUPABASE_ANON_KEY` | Kunci **publishable** atau **anon** |

Jangan memakai kunci **secret** atau **service_role**, karena nilai di file ini ikut terkirim ke browser.
