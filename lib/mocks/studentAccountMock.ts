import { StudentCredential } from "@/lib/types/studentAccountType";

// Data contoh kartu QR. Sengaja ada 6 siswa (bukan kelipatan 4); 4 siswa pertama
// bernama panjang (38-43 karakter) dan kecamatan juga panjang untuk menguji tata
// letak kartu.
export const MOCK_CARD_KECAMATAN = "Pangalengan Margamukti Sukamaju Kidul";
// Nilai kabupaten/kota ditulis lengkap dengan jenisnya, ditampilkan apa adanya.
export const MOCK_CARD_KABUPATEN = "Kabupaten Bandung Barat";

// Contoh status kartu: siswa 3 sudah pernah dibuatkan kartu (null = belum pernah).
const ISSUED_AT = "2026-11-20T01:15:00Z"; // ISO 8601 UTC (akhiran Z), dikonversi ke Asia/Jakarta di UI

const base = { class_group_name: "Kelas 5 · Cendekia", academic_year: "2026/2027", status: "active" } as const;

export const mockStudentCredentials: StudentCredential[] = [
  { student_id: 1, name: "Muhammad Alfarizqi Putra Pratama Wijaya", nis: "0987654", ...base, qr_regenerated_at: null },
  { student_id: 2, name: "Siti Nurhaliza Azzahra Putri Kusumawardhani", nis: "0098765432", ...base, qr_regenerated_at: null },
  { student_id: 3, name: "Raden Mas Bagaskara Adhitama Wicaksono", nis: "0098765433", ...base, qr_regenerated_at: ISSUED_AT },
  { student_id: 4, name: "Nabila Syakira Anindya Maharani Prameswari", nis: "0098765434", ...base, qr_regenerated_at: null },
  { student_id: 5, name: "Citra Lestari", nis: "0098765435", ...base, qr_regenerated_at: null },
  { student_id: 6, name: "Dewi Anggraini", nis: "0098765436", ...base, qr_regenerated_at: null },
];
