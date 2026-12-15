export type ImportRowError = {
  row: number;
  field: string | null;
  message: string;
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
          {errors.map((error, index) => (
            <tr key={index}>
              <td className="px-3 py-3 font-black text-primary-900">{error.row}</td>
              <td className="px-3 py-3 font-bold text-primary-900">
                {error.field ? (FIELD_LABEL[error.field] ?? error.field) : "—"}
              </td>
              <td className="px-3 py-3 text-red-600">{error.message}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ImportErrorTable;
