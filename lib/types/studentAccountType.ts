// Akun & QR Siswa.
// Akun login siswa dibuat OTOMATIS saat siswa dibuat (username & password
// awal = NISN), jadi tidak ada lagi "generate akun". QR dibuat lewat
// POST /qr-tokens/{studentId}/regenerate; nilai qr_payload hanya dikirim
// SEKALI oleh backend (tidak disimpan), jadi hanya tersedia di sesi ini.
export type StudentCredential = {
  student_id: number;
  name: string;
  nis: string;
  class_group_name: string;
  academic_year: string;
  status: "active" | "inactive" | "graduated";
  // Kapan kartu QR terakhir dibuat: string = sudah pernah (kartu mungkin sudah
  // dibagikan), null = belum pernah, undefined = backend belum mengirim field ini.
  qr_regenerated_at?: string | null;
};

// Siswa yang QR-nya sudah dibuat pada sesi ini dan siap dicetak/diunduh.
export type PrintableQr = {
  student_id: number;
  name: string;
  nis: string; // hanya untuk nama file unduhan, TIDAK dicetak di kartu
  class_label: string; // contoh: "Kelas 4 · b"
  qr_payload: string;
};

// Respons POST /rombels/{rombel_id}/qr-cards (kartu sekelas). Hanya siswa aktif
// yang BELUM pernah punya QR; cards [] adalah respons 200 yang sah.
export type ClassQrCard = {
  student_id: number;
  fullname: string;
  qr_payload: string;
};

export type ClassQrCardsResult = {
  // grade_level ditambahkan FEAT-QR-002; belum ada di BE uji.
  rombel: { id: number; name: string; grade_level?: number | null };
  school: {
    id: number;
    name: string;
    kecamatan: string | null;
    kabupaten: string | null;
  };
  cards: ClassQrCard[];
  meta: { total: number; skipped_already_issued: number };
};

// Data sekolah yang tercetak di kartu. kecamatan/kabupaten null = belum diisi
// (kartu tetap bisa dicetak tanpa bagian yang kosong).
export type CardSchoolInfo = {
  schoolName: string;
  kecamatan: string | null;
  kabupaten: string | null;
};
