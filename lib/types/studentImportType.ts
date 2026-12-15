// Alur import Excel siswa (all-or-nothing, IMP-AON-01):
//   Preview (POST /student-imports/preview, file .xlsx + rombel_id)
//   -> Commit (POST /student-imports/commit, file yang sama + rombel_id)
// Commit diproses sinkron: hasil langsung ada di response.

// Baris yang gagal validasi di preview. errors = { field: [pesan, ...] }.
export type ImportInvalidRow = {
  row: number; // nomor baris di Excel (baris 1 = header)
  errors: Record<string, string[]>;
  codes?: Record<string, string>;
};

// Contoh baris valid (backend hanya mengirim 5 baris pertama).
export type ImportSampleRow = {
  row: number;
  data: { name: string; nisn: string; gender: string };
};

export type ImportPreviewResult = {
  total_rows: number;
  valid_count: number;
  invalid_count: number;
  invalid_rows: ImportInvalidRow[];
  sample_valid: ImportSampleRow[];
  // Ditambahkan FEAT-ADMIN-002b; belum ada di BE uji. Tanpa keduanya, preview
  // yang lolos belum menjamin commit lolos.
  errors?: ImportCommitError[];
  can_commit?: boolean;
};

export type ImportCommitError = {
  row: number;
  field: string | null;
  code: string;
  message: string;
};

export type ImportCommitResult = {
  batch_id: number;
  // false = TIDAK ADA siswa yang disimpan (walau HTTP 200).
  committed?: boolean;
  total_rows: number;
  processed_rows: number;
  successful_rows: number;
  rejected_rows: number;
  errors: ImportCommitError[];
};

// GET /student-imports/status/{batchId}: membaca hasil batch yang sudah selesai.
// Galat request preview/commit (bukan galat per baris).
export type ImportFailure = {
  message: string;
  details: string[];
  // true = respons commit tidak diterima: data mungkin sudah tersimpan.
  uncertain: boolean;
};

export type ImportBatchStatus = {
  batch_id: number;
  status: string;
  total_rows: number;
  processed_rows: number;
  successful_rows: number;
  rejected_rows: number;
  errors: ImportCommitError[];
};
