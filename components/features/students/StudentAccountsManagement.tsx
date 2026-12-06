"use client";

import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/redux/store";
import {
  fetchStudentCredentials,
  regenerateQrBatch,
  clearQrMessages,
  clearQrPayloads,
} from "@/redux/features/studentAccount/studentAccountSlice";
import useAuth from "@/hook/useAuth";
import { MOCK_CARD_KABUPATEN, MOCK_CARD_KECAMATAN } from "@/lib/mocks/studentAccountMock";
import { CardSchoolInfo, PrintableQr, StudentCredential } from "@/lib/types/studentAccountType";
import { isMockEnabled } from "@/lib/utils/mock";
import QrActionPanel from "@/components/features/students/QrActionPanel";
import StudentCredentialTable from "@/components/features/students/StudentCredentialTable";
import QrPrintModal from "@/components/features/students/QrPrintModal";
import ResetPasswordModal from "@/components/features/students/ResetPasswordModal";
import SpinLoader from "@/components/ui/Loader/SpinLoader";
import ErrorAlert from "@/components/ui/Alert/ErrorAlert";

function StudentAccountsManagement() {
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [printInitialIds, setPrintInitialIds] = useState<number[]>([]);
  const [resetTarget, setResetTarget] = useState<StudentCredential | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<StudentCredential | null>(null);

  const dispatch = useDispatch<AppDispatch>();
  const { user } = useAuth();
  const { credentials, loading, error, qrPayloads, qrBusyIds, qrMessage, qrError } = useSelector(
    (state: RootState) => state.studentAccount
  );

  useEffect(() => {
    dispatch(fetchStudentCredentials());
    // qr_payload bersifat rahasia: hapus dari memori saat halaman ditutup.
    return () => {
      dispatch(clearQrPayloads());
    };
  }, [dispatch]);

  const readyIds = useMemo(() => Object.keys(qrPayloads).map(Number), [qrPayloads]);

  const printableQrs = useMemo<PrintableQr[]>(
    () =>
      credentials
        .filter((credential) => qrPayloads[credential.student_id])
        .map((credential) => ({
          student_id: credential.student_id,
          name: credential.name,
          nis: credential.nis,
          class_label: credential.class_group_name,
          qr_payload: qrPayloads[credential.student_id],
        })),
    [credentials, qrPayloads]
  );

  // Data sekolah di kartu. Kecamatan (schools.kecamatan, FEAT-SCHOOL-001) dan
  // kabupaten belum tersedia di kontrak API, jadi di backend asli dikosongkan dulu
  // (pratinjau menampilkan peringatan, bukan teks "null"); data contoh hanya di mode dummy.
  const school: CardSchoolInfo = {
    schoolName: user?.school?.name ?? "-",
    kecamatan: isMockEnabled() ? MOCK_CARD_KECAMATAN : null,
    kabupaten: isMockEnabled() ? MOCK_CARD_KABUPATEN : null,
  };

  // Tanpa retry otomatis dan tanpa klik ganda: tiap panggilan sukses membuat QR
  // baru dan membatalkan yang lama.
  const handleConfirmCreate = async () => {
    const target = confirmTarget;
    if (!target || qrBusyIds.includes(target.student_id)) return;
    setConfirmTarget(null);

    const result = await dispatch(regenerateQrBatch([target.student_id]));
    if (regenerateQrBatch.fulfilled.match(result) && result.payload.payloads[target.student_id]) {
      setPrintInitialIds([target.student_id]);
      setIsPrintOpen(true);
    }
  };

  const handleOpenPrintList = () => {
    setPrintInitialIds(readyIds);
    setIsPrintOpen(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-primary-900/55">Kelola Siswa</p>
        <h1 className="mt-1 text-2xl font-extrabold text-primary-900">Akun &amp; QR Siswa</h1>
        <p className="mt-1 max-w-xl text-sm font-semibold text-primary-900/55">
          Buat kartu QR login untuk siswa lalu cetak, atau reset password siswa.
        </p>
      </div>

      <QrActionPanel readyToPrintCount={printableQrs.length} onOpenPrintList={handleOpenPrintList} />

      {qrMessage && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-3 text-sm font-bold text-emerald-700">
          <span>{qrMessage}</span>
          <button
            type="button"
            onClick={() => dispatch(clearQrMessages())}
            className="rounded-lg px-2 font-black text-emerald-600 transition hover:bg-emerald-100"
            aria-label="Tutup pesan"
          >
            ×
          </button>
        </div>
      )}

      {qrError && <ErrorAlert message={qrError} onClose={() => dispatch(clearQrMessages())} />}
      {qrError && (
        <p className="-mt-3 text-xs font-semibold text-primary-900/55">
          Jika pembuatan kartu gagal atau terputus, periksa dulu daftar di bawah sebelum mencoba
          lagi, karena setiap percobaan yang berhasil membuat QR baru.
        </p>
      )}
      {error && <ErrorAlert message={error} />}

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <SpinLoader size={40} />
        </div>
      ) : (
        <div>
          <h2 className="mb-3 text-sm font-black text-primary-900">Daftar Siswa</h2>
          <p className="mb-3 -mt-2 text-xs font-semibold text-primary-900/55">
            Status kartu hanya menunjukkan kartu yang dibuat pada sesi ini; backend tidak
            menyimpan QR yang sudah pernah dibuat.
          </p>
          <StudentCredentialTable
            credentials={credentials}
            readyIds={readyIds}
            busyIds={qrBusyIds}
            onCreateCard={setConfirmTarget}
            onResetPassword={setResetTarget}
          />
        </div>
      )}

      {confirmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-[2rem] bg-white p-5 shadow-2xl">
            <h2 className="text-sm font-extrabold text-primary-900">Buat kartu QR baru?</h2>
            <p className="mt-2 text-xs font-semibold text-primary-900/60">
              Kartu QR lama milik <span className="font-black">{confirmTarget.name}</span>{" "}
              (termasuk yang sudah dicetak) langsung tidak berlaku lagi.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={handleConfirmCreate}
                disabled={qrBusyIds.includes(confirmTarget.student_id)}
                className="flex-1 rounded-xl bg-primary-500 px-4 py-2.5 text-xs font-black text-white transition hover:bg-primary-600 disabled:opacity-50"
              >
                Ya, buat kartu
              </button>
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="flex-1 rounded-xl border border-primary-200 px-4 py-2.5 text-xs font-black text-primary-900 transition hover:bg-primary-50"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {isPrintOpen && (
        <QrPrintModal
          items={printableQrs}
          school={school}
          initialSelectedIds={printInitialIds}
          onClose={() => setIsPrintOpen(false)}
          onClear={() => dispatch(clearQrPayloads())}
        />
      )}

      {resetTarget && (
        <ResetPasswordModal
          studentId={resetTarget.student_id}
          studentName={resetTarget.name}
          onClose={() => setResetTarget(null)}
        />
      )}
    </div>
  );
}

export default StudentAccountsManagement;
