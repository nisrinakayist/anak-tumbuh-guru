"use client";

import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/redux/store";
import {
  fetchStudentCredentials,
  regenerateQrBatch,
  createClassQrCards,
  clearQrMessages,
  clearQrPayloads,
  clearClassMessages,
} from "@/redux/features/studentAccount/studentAccountSlice";
import useCooldown from "@/hook/useCooldown";
import { RATE_LIMIT_MESSAGE } from "@/lib/api/client";
import useAuth from "@/hook/useAuth";
import { getMeApi } from "@/lib/api/authApi";
import { UserSchool } from "@/lib/types/userType";
import { CardSchoolInfo, PrintableQr, StudentCredential } from "@/lib/types/studentAccountType";
import { formatShortDate } from "@/lib/utils/date";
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
  const [acknowledged, setAcknowledged] = useState(false);
  // Data sekolah terbaru dari GET /auth/me, diambil ulang tiap kali kartu dibuat.
  const [freshSchool, setFreshSchool] = useState<UserSchool | null>(null);

  const dispatch = useDispatch<AppDispatch>();
  const { user } = useAuth();
  const {
    credentials,
    loading,
    error,
    qrPayloads,
    qrBusyIds,
    qrMessage,
    qrError,
    classBusy,
    classInfo,
    classError,
    classUncertain,
    classCardNames,
    classCardLabel,
  } = useSelector((state: RootState) => state.studentAccount);
  const { remaining: classCooldown, start: startClassCooldown } = useCooldown();

  useEffect(() => {
    dispatch(fetchStudentCredentials());
    // qr_payload bersifat rahasia: hapus dari memori saat halaman ditutup.
    return () => {
      dispatch(clearQrPayloads());
    };
  }, [dispatch]);

  const readyIds = useMemo(() => Object.keys(qrPayloads).map(Number), [qrPayloads]);

  const printableQrs = useMemo<PrintableQr[]>(() => {
    const known = credentials
      .filter((credential) => qrPayloads[credential.student_id])
      .map((credential) => ({
        student_id: credential.student_id,
        name: credential.name,
        nis: credential.nis,
        class_label: credential.class_group_name,
        qr_payload: qrPayloads[credential.student_id],
      }));

    // Kartu sekelas untuk siswa yang belum ada di daftar yang sedang tampil.
    const knownIds = new Set(known.map((item) => item.student_id));
    const extra = Object.keys(qrPayloads)
      .map(Number)
      .filter((id) => !knownIds.has(id))
      .map((id) => ({
        student_id: id,
        name: classCardNames[id] ?? `Siswa ${id}`,
        nis: String(id),
        // Kelas sama dengan siswa lain di daftar (guru hanya punya satu rombel).
        class_label: classCardLabel ?? credentials[0]?.class_group_name ?? "",
        qr_payload: qrPayloads[id],
      }));

    return [...known, ...extra];
  }, [credentials, qrPayloads, classCardNames, classCardLabel]);

  // Perkiraan tampilan: siswa aktif yang belum punya kartu. null = ada siswa aktif yang
  // statusnya belum diketahui (backend belum mengirim qr_regenerated_at).
  const activeCredentials = credentials.filter((credential) => credential.status === "active");
  const hasUnknown = activeCredentials.some((credential) => credential.qr_regenerated_at === undefined);
  const pendingEstimate = hasUnknown
    ? null
    : activeCredentials.filter((credential) => credential.qr_regenerated_at === null).length;

  // Data sekolah di kartu dari school pada GET /auth/me: {id, name, kecamatan,
  // kabupaten}. Nilai null/belum ada ditampilkan sebagai peringatan di pratinjau,
  // bukan teks "null". Diambil ulang tiap kartu dibuat (lihat handleConfirmCreate).
  const schoolSource = freshSchool ?? user?.school ?? null;
  const school: CardSchoolInfo = {
    schoolName: schoolSource?.name ?? "-",
    kecamatan: schoolSource?.kecamatan ?? null,
    kabupaten: schoolSource?.kabupaten ?? null,
  };

  // Peringatan wilayah kosong (kartu tetap bisa dicetak tanpa bagian yang kosong).
  const missingRegion = [!school.kecamatan && "kecamatan", !school.kabupaten && "kabupaten/kota"].filter(
    Boolean
  );
  const regionWarning =
    schoolSource && missingRegion.length
      ? `Nama ${missingRegion.join(" dan ")} sekolah belum diisi. Kartu tetap bisa dicetak tanpa bagian yang kosong; minta Super Admin melengkapinya.`
      : null;

  // Tanpa retry otomatis dan tanpa klik ganda: tiap panggilan sukses membuat QR
  // baru dan membatalkan yang lama.
  // Siswa yang SUDAH pernah dibuatkan kartu (kartunya mungkin sudah dibagikan):
  // konfirmasi lebih keras dan wajib dicentang dulu.
  const alreadyIssued = Boolean(confirmTarget?.qr_regenerated_at);

  const openConfirm = (credential: StudentCredential) => {
    setAcknowledged(false);
    setConfirmTarget(credential);
  };

  const handleConfirmCreate = async () => {
    const target = confirmTarget;
    if (!target || qrBusyIds.includes(target.student_id)) return;
    if (target.qr_regenerated_at && !acknowledged) return;
    setConfirmTarget(null);

    // Ambil ulang data sekolah (kecamatan/kabupaten bisa baru diubah Super Admin)
    // bersamaan dengan pembuatan kartu, supaya nilai terbaru yang tercetak.
    const mePromise = getMeApi();
    const result = await dispatch(regenerateQrBatch([target.student_id]));
    const me = await mePromise;
    if (me.ok && me.data.school) setFreshSchool(me.data.school);

    if (regenerateQrBatch.fulfilled.match(result) && result.payload.payloads[target.student_id]) {
      setPrintInitialIds([target.student_id]);
      setIsPrintOpen(true);
    }
  };

  // Kartu sekelas: TIDAK idempoten, tanpa retry otomatis, tombol terkunci saat proses.
  const handleCreateClassCards = async () => {
    if (classBusy || classCooldown > 0) return;

    const result = await dispatch(createClassQrCards());

    if (createClassQrCards.fulfilled.match(result)) {
      setFreshSchool(result.payload.school);
      dispatch(fetchStudentCredentials()); // sinkronkan lencana kartu di tabel
      const ids = result.payload.cards.map((card) => card.student_id);
      if (ids.length) {
        setPrintInitialIds(ids);
        setIsPrintOpen(true);
      }
      return;
    }

    if (result.payload?.message === RATE_LIMIT_MESSAGE) startClassCooldown(60);
    // Respons tidak diterima: kartu mungkin sudah dibuat, muat ulang daftar untuk memeriksa.
    if (result.payload?.uncertain) dispatch(fetchStudentCredentials());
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

      <QrActionPanel
        readyToPrintCount={printableQrs.length}
        onOpenPrintList={handleOpenPrintList}
        pendingEstimate={pendingEstimate}
        activeStudentCount={activeCredentials.length}
        classBusy={classBusy}
        cooldownSeconds={classCooldown}
        onCreateClassCards={handleCreateClassCards}
        regionWarning={regionWarning}
      />

      {classInfo && classInfo.created > 0 && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-3 text-sm font-bold text-emerald-700">
          <span>
            {classInfo.created} kartu dibuat
            {classInfo.skipped > 0
              ? `; ${classInfo.skipped} siswa dilewati karena sudah pernah dibuatkan kartu`
              : ""}
            . Cetak sebelum menutup halaman.
          </span>
          <button
            type="button"
            onClick={() => dispatch(clearClassMessages())}
            className="rounded-lg px-2 font-black text-emerald-600 transition hover:bg-emerald-100"
            aria-label="Tutup pesan"
          >
            ×
          </button>
        </div>
      )}

      {classInfo && classInfo.created === 0 && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm font-bold text-amber-800">
          <span>
            Tidak ada kartu baru dibuat. Tidak ada siswa aktif yang belum pernah dibuatkan kartu
            {classInfo.skipped > 0 ? ` (${classInfo.skipped} siswa dilewati)` : ""}. Untuk kartu yang
            hilang, gunakan &ldquo;Buat kartu&rdquo; pada siswa tersebut.
          </span>
          <button
            type="button"
            onClick={() => dispatch(clearClassMessages())}
            className="rounded-lg px-2 font-black text-amber-700 transition hover:bg-amber-100"
            aria-label="Tutup pesan"
          >
            ×
          </button>
        </div>
      )}

      {classError && (
        <div className="space-y-2">
          <ErrorAlert message={classError} onClose={() => dispatch(clearClassMessages())} />
          {classUncertain && (
            <p className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-800">
              Respons dari server tidak diterima, jadi kartu MUNGKIN sudah dibuat. Jangan menekan
              tombol lagi dulu. Periksa kolom &ldquo;Kartu QR&rdquo; pada daftar siswa di bawah (daftar
              dimuat ulang otomatis). Siswa yang sudah tercatat &ldquo;Sudah pernah dibuat&rdquo; tetapi
              kartunya tidak muncul di layar bisa dibuatkan kartu ulang lewat &ldquo;Buat kartu&rdquo;
              pada siswa tersebut.
            </p>
          )}
        </div>
      )}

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
            onCreateCard={openConfirm}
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

            {alreadyIssued && (
              <div className="mt-3 rounded-2xl border border-red-100 bg-red-50 p-3">
                <p className="text-xs font-black text-red-700">
                  Siswa ini sudah pernah dibuatkan kartu
                  {confirmTarget.qr_regenerated_at && formatShortDate(confirmTarget.qr_regenerated_at)
                    ? ` (${formatShortDate(confirmTarget.qr_regenerated_at)})`
                    : ""}
                  .
                </p>
                <p className="mt-1 text-xs font-semibold text-red-700">
                  Kartu yang sudah dibagikan akan langsung tidak bisa dipakai untuk login. Lanjutkan
                  hanya jika kartunya hilang atau rusak.
                </p>
                <label className="mt-2 flex cursor-pointer items-start gap-2 text-xs font-bold text-red-800">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 accent-red-600"
                    checked={acknowledged}
                    onChange={(event) => setAcknowledged(event.target.checked)}
                  />
                  Saya paham dan ingin membuat kartu baru
                </label>
              </div>
            )}

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={handleConfirmCreate}
                disabled={
                  qrBusyIds.includes(confirmTarget.student_id) ||
                  (alreadyIssued && !acknowledged)
                }
                className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-black text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  alreadyIssued ? "bg-red-600 hover:bg-red-700" : "bg-primary-500 hover:bg-primary-600"
                }`}
              >
                {alreadyIssued ? "Ya, buat kartu baru" : "Ya, buat kartu"}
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
