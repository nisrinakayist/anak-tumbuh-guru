"use client";

import { useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/redux/store";
import {
  previewStudentImport,
  commitStudentImport,
  resetImportWizard,
} from "@/redux/features/students/studentSlice";
import { fetchClassroomDashboard } from "@/redux/features/classroom/classroomSlice";
import { downloadStudentImportTemplateApi } from "@/lib/api/studentApi";
import { saveBlob } from "@/lib/utils/download";
import { validateImportFile } from "@/lib/utils/importFile";
import { isMockEnabled } from "@/lib/utils/mock";
import FileInput from "@/components/ui/File/FileInput";
import PrimaryButton from "@/components/ui/Button/PrimaryButton";
import ErrorAlert from "@/components/ui/Alert/ErrorAlert";
import ImportPreviewTable from "@/components/features/students/ImportPreviewTable";
import ImportErrorTable from "@/components/features/students/ImportErrorTable";

type ImportStudentWizardProps = {
  onClose: () => void;
};

function ImportStudentWizard({ onClose }: ImportStudentWizardProps) {
  const dispatch = useDispatch<AppDispatch>();
  const { importStep, importLoading, importError, importPreview, importResult } = useSelector(
    (state: RootState) => state.student
  );

  // File dipegang di sini (bukan di Redux): backend meminta file yang SAMA
  // dikirim lagi saat commit.
  const fileRef = useRef<File | null>(null);
  const [templateError, setTemplateError] = useState<string | null>(null);
  const [templateLoading, setTemplateLoading] = useState(false);

  const handleClose = () => {
    fileRef.current = null;
    dispatch(resetImportWizard());
    onClose();
  };

  const handleFileSelect = (file: File) => {
    if (importLoading) return;
    const problem = validateImportFile(file);
    if (problem) {
      fileRef.current = null;
      dispatch(resetImportWizard());
      setTemplateError(problem);
      return;
    }
    setTemplateError(null);
    fileRef.current = file;
    dispatch(previewStudentImport(file));
  };

  const handleCommit = async () => {
    if (!fileRef.current || importLoading) return;
    const result = await dispatch(commitStudentImport(fileRef.current));
    // Muat ulang bila tersimpan, atau bila hasilnya tidak pasti.
    const saved =
      commitStudentImport.fulfilled.match(result) && result.payload.committed !== false;
    const uncertain =
      commitStudentImport.rejected.match(result) && (result.payload?.uncertain ?? true);
    if (saved || uncertain) dispatch(fetchClassroomDashboard());
  };

  const handleUploadFixed = () => {
    fileRef.current = null;
    dispatch(resetImportWizard());
  };

  const handleDownloadTemplate = async () => {
    setTemplateError(null);
    setTemplateLoading(true);
    const result = await downloadStudentImportTemplateApi();
    setTemplateLoading(false);

    if (!result.ok) {
      setTemplateError(result.error.message);
      return;
    }
    saveBlob(result.data.blob, result.data.filename ?? "template-import-siswa.xlsx");
  };

  const validCount = importPreview?.valid_count ?? 0;
  const invalidCount = importPreview?.invalid_count ?? 0;
  const canCommit =
    validCount > 0 &&
    invalidCount === 0 &&
    importPreview?.can_commit !== false &&
    !importPreview?.errors?.length;
  const rejectedAll = importResult?.committed === false;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary-900/50 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[2rem] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-primary-50 px-5 py-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-primary-500">
              Kelola Siswa
            </p>
            <h2 className="mt-1 text-lg font-black text-primary-900">Import Siswa via Excel</h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={importLoading}
            className="rounded-xl p-2 text-primary-900/50 transition hover:bg-primary-50"
            aria-label="Tutup"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {importError && (
            <div className="mb-4 space-y-2">
              <ErrorAlert message={importError.message} />
              {importError.details.length > 0 && (
                <ul className="list-disc space-y-0.5 pl-8 text-xs font-semibold text-red-600">
                  {importError.details.map((detail, index) => (
                    <li key={index}>{detail}</li>
                  ))}
                </ul>
              )}
              {importError.uncertain && (
                <p className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-800">
                  Respons dari server tidak diterima, jadi siswa MUNGKIN sudah tersimpan. Periksa
                  daftar siswa dulu sebelum mengimpor file yang sama lagi.
                </p>
              )}
            </div>
          )}
          {templateError && <ErrorAlert message={templateError} onClose={() => setTemplateError(null)} />}

          {importStep === "idle" && (
            <div className="space-y-3">
              <FileInput
                accept=".xlsx"
                description={`Format .xlsx sesuai template (kolom: Nama Lengkap, NISN, Gender), maksimal 4 MB. Jumlah baris juga dibatasi server. Semua baris harus benar, jika tidak, tidak ada siswa yang disimpan.`}
                onFileSelect={handleFileSelect}
              />
              {!isMockEnabled() && (
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  disabled={templateLoading}
                  className="w-full rounded-xl border border-primary-200 px-4 py-2.5 text-xs font-black text-primary-900 transition hover:bg-primary-50 disabled:opacity-50"
                >
                  {templateLoading ? "Mengunduh..." : "Unduh Template Excel"}
                </button>
              )}
            </div>
          )}

          {importLoading && importStep === "idle" && (
            <p className="mt-4 text-center text-xs font-bold text-primary-500">
              Memvalidasi file...
            </p>
          )}

          {importStep === "preview" && importPreview && (
            <div className="space-y-4">
              <p className="text-xs font-bold text-primary-900/60">
                {importPreview.total_rows} baris · {validCount} valid · {invalidCount} error
              </p>
              <ImportPreviewTable preview={importPreview} />
              {canCommit ? (
                <>
                  <PrimaryButton type="button" isLoading={importLoading} onClick={handleCommit}>
                    Import {validCount} Siswa
                  </PrimaryButton>
                  {importPreview.can_commit === undefined && (
                    <p className="text-center text-xs font-semibold text-primary-900/55">
                      Server masih memeriksa ulang saat import. Bila ada satu baris bermasalah,
                      tidak ada siswa yang disimpan.
                    </p>
                  )}
                </>
              ) : (
                <>
                  <PrimaryButton type="button" disabled>
                    Import tidak bisa dilakukan
                  </PrimaryButton>
                  <p className="text-center text-xs font-semibold text-red-600">
                    Perbaiki semua kesalahan pada file, lalu unggah file perbaikan.
                  </p>
                </>
              )}
              <button
                type="button"
                onClick={handleUploadFixed}
                disabled={importLoading}
                className="w-full rounded-xl border border-primary-200 px-4 py-2.5 text-xs font-black text-primary-900 transition hover:bg-primary-50 disabled:opacity-50"
              >
                Unggah file perbaikan
              </button>
            </div>
          )}

          {importStep === "done" && importResult && (
            <div className="py-6 text-center">
              <div
                className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
                  rejectedAll ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-600"
                }`}
              >
                <span className="text-2xl">{rejectedAll ? "!" : "✓"}</span>
              </div>
              <h3 className="mt-4 text-lg font-black text-primary-900">
                {rejectedAll ? "Tidak ada siswa yang disimpan" : "Import selesai"}
              </h3>
              <p className="mt-2 text-sm font-semibold text-primary-900/60">
                {rejectedAll
                  ? "Perbaiki semua kesalahan di bawah, lalu unggah file perbaikan."
                  : `${importResult.successful_rows} siswa berhasil ditambahkan ke rombel.`}
              </p>

              {importResult.errors.length > 0 && (
                <div className="mt-4">
                  <ImportErrorTable errors={importResult.errors} />
                </div>
              )}

              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {rejectedAll && (
                  <button
                    type="button"
                    onClick={handleUploadFixed}
                    className="rounded-xl bg-primary-500 px-5 py-3 text-sm font-black text-white transition hover:bg-primary-600"
                  >
                    Unggah file perbaikan
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-xl border border-primary-200 px-5 py-3 text-sm font-black text-primary-900 transition hover:bg-primary-50"
                >
                  {rejectedAll ? "Tutup" : "Selesai"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ImportStudentWizard;
