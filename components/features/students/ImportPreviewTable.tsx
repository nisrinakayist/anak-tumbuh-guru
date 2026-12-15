import { ImportPreviewResult } from "@/lib/types/studentImportType";
import ImportErrorTable, { ImportRowError } from "@/components/features/students/ImportErrorTable";

type ImportPreviewTableProps = {
  preview: ImportPreviewResult;
};

// errors[] (bila sudah dikirim backend) lebih lengkap daripada invalid_rows.
const toRowErrors = (preview: ImportPreviewResult): ImportRowError[] =>
  preview.errors?.length
    ? preview.errors
    : preview.invalid_rows.flatMap((row) =>
        Object.entries(row.errors).flatMap(([field, messages]) =>
          messages.map((message) => ({ row: row.row, field, message }))
        )
      );

// Backend hanya mengirim 5 contoh baris valid dan SELURUH baris yang error,
// jadi tabel contoh dan daftar error ditampilkan terpisah.
function ImportPreviewTable({ preview }: ImportPreviewTableProps) {
  const errors = toRowErrors(preview);

  return (
    <div className="space-y-4">
      {errors.length > 0 && <ImportErrorTable errors={errors} />}

      {preview.sample_valid.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-bold text-primary-900/60">
            Contoh baris valid (maksimal {preview.sample_valid.length} baris pertama)
          </p>
          <div className="overflow-x-auto rounded-2xl border border-primary-100">
            <table className="w-full min-w-[480px] text-left text-xs">
              <thead className="bg-primary-50 text-primary-900/60">
                <tr>
                  <th className="px-3 py-3 font-bold">Baris</th>
                  <th className="px-3 py-3 font-bold">Nama</th>
                  <th className="px-3 py-3 font-bold">NISN</th>
                  <th className="px-3 py-3 font-bold">Gender</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary-50">
                {preview.sample_valid.map((row) => (
                  <tr key={row.row}>
                    <td className="px-3 py-3 text-primary-900/45">{row.row}</td>
                    <td className="px-3 py-3 font-bold text-primary-900">{row.data.name || "—"}</td>
                    <td className="px-3 py-3 text-primary-900">{row.data.nisn || "—"}</td>
                    <td className="px-3 py-3 text-primary-900">{row.data.gender || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default ImportPreviewTable;
