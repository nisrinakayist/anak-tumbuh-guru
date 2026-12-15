// Batas import siswa dari backend: hanya .xlsx, maksimal 4 MB. Batas jumlah baris
// diperiksa server (422 berisi pesannya) dan sengaja tidak ditulis di FE.
export const IMPORT_MAX_BYTES = 4 * 1024 * 1024;

export const validateImportFile = (file: File): string | null => {
  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    return "Hanya file .xlsx yang bisa diimport. Gunakan template Excel yang disediakan.";
  }
  if (file.size > IMPORT_MAX_BYTES) {
    return "Ukuran file melebihi 4 MB.";
  }
  return null;
};
