
# Kontrak API: Pengajuan Cuti

## 1. GET /api/pengajuan-cuti

Mengambil daftar semua pengajuan cuti.

| Item       | Nilai                          |
|------------|--------------------------------|
| **Alamat** | `/api/pengajuan-cuti`          |
| **Method** | `GET`                          |
| **Isian**  | Tidak ada (tanpa request body) |

### Jawaban Berhasil — `200 OK`

```json
{
  "berhasil": true,
  "data": [
    {
      "id": "C001",
      "karyawanId": "dina",
      "nama": "Dina",
      "tanggalMulai": "2026-09-24",
      "tanggalSelesai": "2026-09-25",
      "alasan": "Menghadiri pernikahan saudara di Bandung",
      "status": "disetujui"
    }
  ]
}
```

---

## 2. POST /api/pengajuan-cuti

Membuat pengajuan cuti baru.

| Item       | Nilai                 |
|------------|-----------------------|
| **Alamat** | `/api/pengajuan-cuti` |
| **Method** | `POST`                |

### Isian (Request Body — JSON)

| Field          | Tipe     | Wajib | Keterangan                     |
|----------------|----------|-------|--------------------------------|
| karyawanId     | `string` | Ya    | ID karyawan yang mengajukan    |
| tanggalMulai   | `string` | Ya    | Format `YYYY-MM-DD`            |
| tanggalSelesai | `string` | Ya    | Format `YYYY-MM-DD`, >= mulai  |
| alasan         | `string` | Ya    | Minimal 1 karakter (non-kosong)|

### Jawaban Berhasil — `201 Created`

```json
{
  "berhasil": true,
  "pesan": "Pengajuan cuti berhasil dibuat.",
  "data": {
    "id": "C013",
    "karyawanId": "dina",
    "tanggalMulai": "2026-12-01",
    "tanggalSelesai": "2026-12-03",
    "alasan": "Liburan akhir tahun",
    "status": "menunggu"
  }
}
```

### Jawaban Gagal — `400 Bad Request`

**Contoh 1: Field kosong**
```json
{
  "berhasil": false,
  "pesan": "Semua field wajib diisi: karyawanId, tanggalMulai, tanggalSelesai, alasan."
}
```

**Contoh 2: Tanggal tidak valid**
```json
{
  "berhasil": false,
  "pesan": "tanggalSelesai harus sama atau setelah tanggalMulai."
}
```
