// Terjemahan kode galat import ke bahasa yang mudah dipahami (FE-IMP-001).
// validation_failed sengaja tidak diterjemahkan: pesan server berisi alasan persisnya.
export const IMPORT_CODE_MESSAGES: Record<string, string> = {
  cross_school_nisn: "NISN ini sudah terdaftar di sekolah lain.",
  duplicate_assignment: "Siswa ini sudah terdaftar di rombel.",
  assignment_conflict: "Penempatan kelas siswa ini bertentangan dengan data yang sudah ada.",
  nisn_conflicts_with_staff_username:
    "NISN ini sama dengan username akun guru atau staf. Periksa kembali NISN-nya.",
  rombel_mismatch: "Baris ini tidak sesuai dengan rombel yang dipilih untuk import.",
  duplicate_in_file: "Data ini kembar dengan baris lain di file yang sama.",
  student_create_rejected: "Data siswa pada baris ini ditolak sistem. Periksa kembali isi barisnya.",
  unexpected_error: "Terjadi kesalahan tak terduga pada baris ini. Bila berulang, hubungi admin.",
};
