import { IMPORT_CODE_MESSAGES } from "@/lib/constants/importErrors";

export type ImportRowError = {
  row: number;
  field: string | null;
  message: string;
  code?: string;
};

const FIELD_LABEL: Record<string, string> = {
  name: "Nama Lengkap",
  nisn: "NISN",
  gender: "Gender",
  general: "Umum",
};

// Semua kesalahan import: baris Excel, kolom, dan alasan.
function ImportErrorTable({ errors }: { errors: ImportRowError[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-red-100 text-left">
      <table className="w-full min-w-[420px] text-xs">
        <thead className="bg-red-50 text-red-700">
          <tr>
            <th className="px-3 py-3 font-bold">Baris Excel</th>
            <th className="px-3 py-3 font-bold">Kolom</th>
            <th className="px-3 py-3 font-bold">Alasan</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-red-50">
          {errors.map((error, index) => {
            const translated = error.code ? IMPORT_CODE_MESSAGES[error.code] : undefined;
            return (
              <tr key={index}>
                <td className="px-3 py-3 font-black text-primary-900">{error.row}</td>
                <td className="px-3 py-3 font-bold text-primary-900">
                  {error.field ? (FIELD_LABEL[error.field] ?? error.field) : "—"}
                </td>
                <td className="px-3 py-3 text-red-600">
                  <p className={translated ? "font-bold" : undefined}>{translated ?? error.message}</p>
                  {/* Pesan asli tetap ditampilkan: bisa memuat rincian, mis. nomor baris kembar. */}
                  {translated && error.message && error.message !== translated && (
                    <p className="mt-0.5 text-[11px] text-red-600/70">{error.message}</p>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default ImportErrorTable;
