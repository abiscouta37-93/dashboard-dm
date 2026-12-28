# Dashboard Fundraising Digital Marketing

Web dashboard yang terbit lewat GitHub Pages. Data diambil dari Google Sheet setiap pagi pukul 06.17 WIB.

Repo dan web ini hanya memuat angka gabungan. Nama, nomor HP, email, dan ID transaksi donatur tidak diambil dari sheet. **Jangan mengunggah file sheet ke repo ini.**

## Menerbitkan

1. Di repo: **Settings → Pages → Source**, pilih **GitHub Actions**.
2. Buka tab **Actions**, pilih **Perbarui dan terbitkan dashboard**, lalu **Run workflow**. Alamat web muncul setelah selesai.

## Menyambungkan ke Google Sheet

Tanpa langkah ini, web tetap terbit dengan data terakhir yang tersimpan di repo.

1. Di [Google Cloud Console](https://console.cloud.google.com/), buat project dan aktifkan **Google Sheets API**.
2. Di **IAM & Admin → Service Accounts**, buat akun robot, lalu buat kunci jenis **JSON**.
3. Bagikan Google Sheet ke alamat email akun robot itu sebagai **Viewer**.
4. Di repo: **Settings → Secrets and variables → Actions**, tambahkan dua secret:
   - `GOOGLE_SERVICE_ACCOUNT`: seluruh isi file kunci JSON
   - `SHEET_ID`: bagian alamat sheet di antara `/d/` dan `/edit`
5. Jalankan **Run workflow** sekali lagi.

Kunci JSON sama seperti kata sandi. Simpan hanya di Secrets, jangan di dalam kode.

## Melihat di komputer sendiri

```bash
npx serve site
```
