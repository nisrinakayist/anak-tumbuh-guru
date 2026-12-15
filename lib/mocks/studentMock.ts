import { AddStudentPayload, Student } from "@/lib/types/studentType";
import { ImportCommitResult, ImportPreviewResult } from "@/lib/types/studentImportType";
import { mockStudents } from "@/lib/mocks/classroomMock";

// Siswa baru benar-benar di-push ke mockStudents (array yang sama dipakai
// getMockClassroomDashboard), jadi begitu dashboard di-refresh siswa baru
// langsung kelihatan di tabel.
export const buildMockAddStudent = (payload: AddStudentPayload): Student => {
  const newStudent: Student = {
    id: mockStudents.length + 1,
    name: payload.name,
    nis: payload.nis,
    gender: payload.gender,
    status: "active",
    points: 0,
    is_premium: false,
    premium_until: null,
    level: 1,
    class_rank: mockStudents.length + 1,
    today_status: "not_filled",
  };

  mockStudents.push(newStudent);
  return newStudent;
};

// Data dummy import. Nama file menentukan skenario supaya semua alur bisa dicoba:
//   mengandung "salah" -> preview menemukan kesalahan (tombol import nonaktif)
//   mengandung "gagal" -> preview lolos, tetapi commit menolak (committed: false)
//   selain itu         -> preview dan commit berhasil
export const buildMockImportPreview = (fileName: string): ImportPreviewResult => {
  const invalid = fileName.toLowerCase().includes("salah");
  return {
    total_rows: invalid ? 3 : 2,
    valid_count: 2,
    invalid_count: invalid ? 1 : 0,
    sample_valid: [
      { row: 2, data: { name: "Keisha Ramadhani", nisn: "2025011", gender: "perempuan" } },
      { row: 3, data: { name: "Lutfi Hakim", nisn: "2025012", gender: "laki-laki" } },
    ],
    invalid_rows: invalid
      ? [
          {
            row: 4,
            errors: {
              name: ["Nama Lengkap wajib diisi"],
              nisn: ["Nilai '2025011' kembar dengan baris 2 di file ini"],
            },
          },
        ]
      : [],
  };
};

export const buildMockImportCommit = (fileName: string): ImportCommitResult => {
  const rejected = fileName.toLowerCase().includes("gagal");
  return {
    batch_id: 1,
    committed: !rejected,
    total_rows: 2,
    processed_rows: 2,
    successful_rows: rejected ? 0 : 2,
    rejected_rows: rejected ? 1 : 0,
    errors: rejected
      ? [{ row: 3, field: "nisn", code: "cross_school_nisn", message: "NISN terdaftar di sekolah lain." }]
      : [],
  };
};
