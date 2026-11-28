# Tn.Imgne — FINAL STORE

Website katalog/toko online dengan estetika underground, industrial, punk/alternative streetwear. Seluruh identitas visual dibuat orisinal; ini bukan salinan logo, artwork, atau materi brand lain.

## Isi website
- Storefront responsif: homepage, koleksi, filter produk, katalog, bag/keranjang.
- Checkout: data pelanggan, alamat, kota, kode pos, catatan, pilihan pengiriman, ringkasan dan total.
- Pembayaran Midtrans Snap: kanal yang aktif di akun Midtrans (mis. QRIS, VA, e-wallet, kartu).
- Dashboard admin: login, tambah/edit/hapus produk, harga, stok, kategori, size, warna, tag, foto cover, aktif/nonaktif.
- Dashboard order: detail pesanan, status pembayaran, status pemrosesan, nomor resi.
- Tombol WhatsApp untuk chat customer service.

## Sebelum website bisa menerima transaksi sungguhan
Website ini adalah paket source code siap konfigurasi, bukan website yang sudah terhubung ke akun Supabase/Midtrans milik Anda. Integrasi eksternal memerlukan kredensial akun Anda.

### 1. Supabase
1. Buat project di https://supabase.com.
2. Buka SQL Editor, jalankan seluruh isi `supabase/schema.sql`.
3. Buka Authentication > Users, buat user admin (email + password). Salin UUID user.
4. Jalankan SQL berikut dengan UUID tersebut:
   `insert into public.admin_users(user_id) values ('UUID-ADMIN-ANDA');`
5. Bucket `product-images` dan Storage policies dibuat otomatis oleh SQL schema.
6. Salin Project URL dan anon/public key ke `config.js`.

### 2. Midtrans
1. Buat akun Midtrans dan aktifkan metode pembayaran yang diperlukan.
2. Mulai dari Sandbox; ambil Server Key dari dashboard Midtrans.
3. Atur Notification URL menjadi `https://DOMAIN-ANDA/.netlify/functions/midtrans-webhook`.
4. Uji transaksi Sandbox sebelum mengaktifkan Production.

### 3. Netlify
Deploy folder ini sebagai project Netlify. Environment variables (Site configuration > Environment variables):
- `SUPABASE_URL` = Project URL Supabase
- `SUPABASE_SERVICE_ROLE_KEY` = service_role key Supabase (**rahasia, jangan pernah dimasukkan ke config.js/frontend**)
- `MIDTRANS_SERVER_KEY` = Server Key Midtrans (**rahasia**)
- `MIDTRANS_IS_PRODUCTION` = `false` untuk Sandbox; ubah ke `true` setelah lolos pengujian dan akun production aktif.

Setelah mengubah environment variables, trigger deploy ulang.

### 4. Konfigurasi frontend
Edit `config.js`:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `INSTAGRAM_URL`
- `WHATSAPP_NUMBER` (format internasional tanpa +, spasi atau tanda minus; contoh Indonesia diawali 62)

### 5. Tambahkan produk
Buka `https://DOMAIN-ANDA/admin.html`, login dengan user yang UUID-nya sudah dimasukkan ke tabel `admin_users`, lalu tambah produk. Gambar cover diunggah dari komputer melalui dashboard admin.

## Pengiriman
Tarif saat ini adalah placeholder: Regular Rp20.000, Express Rp35.000, Pickup Rp0. Belum terhubung ke API kurir (JNE/J&T/SiCepat/RajaOngkir), sehingga ongkir harus disesuaikan dengan kebijakan toko sebelum menerima order nyata.

## Catatan operasional penting
- Pembayaran tidak aktif sampai Supabase, Midtrans, webhook dan Netlify environment variables terkonfigurasi.
- Stock dikurangi oleh webhook setelah pembayaran berstatus `settlement` atau `capture`, secara idempotent. Untuk lonjakan transaksi bersamaan, pertimbangkan reservasi stok saat order dibuat agar tidak oversell.
- Chat customer service saat ini adalah shortcut WhatsApp, bukan live-chat inbox multi-agent.
- Setelah konfigurasi, lakukan tes end-to-end: login admin, upload produk, checkout Sandbox, simulasi notifikasi, cek status pembayaran, cek stok, update status kirim dan nomor resi.
- Kode tidak dapat diuji terhadap akun Supabase/Midtrans Anda dari sini. Jangan mengaktifkan Production sebelum pengujian Sandbox berhasil.
