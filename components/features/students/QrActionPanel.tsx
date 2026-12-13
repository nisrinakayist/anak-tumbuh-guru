"use client";

import { useState } from "react";
import { CiViewList } from "react-icons/ci";
import PrimaryButton from "@/components/ui/Button/PrimaryButton";

type QrActionPanelProps = {
  readyToPrintCount: number;
  onOpenPrintList: () => void;

  // Kartu sekelas. pendingEstimate: perkiraan siswa aktif yang belum punya kartu
  // (null = belum diketahui). Angka pasti ada di respons endpoint.
  pendingEstimate: number | null;
  activeStudentCount: number;
  classBusy: boolean;
  cooldownSeconds: number;
  onCreateClassCards: () => void;
  // Peringatan bila kecamatan/kabupaten sekolah kosong (kartu tetap bisa dicetak).
  regionWarning: string | null;
};

// Panel kartu QR: (1) kartu sekelas untuk siswa yang belum punya kartu, (2) daftar
// kartu yang sudah dibuat pada sesi ini siap cetak. Kartu per siswa (QR hilang atau
// siswa baru) dibuat lewat tombol "Buat kartu" di tabel.
function QrActionPanel({
  readyToPrintCount,
  onOpenPrintList,
  pendingEstimate,
  activeStudentCount,
  classBusy,
  cooldownSeconds,
  onCreateClassCards,
  regionWarning,
}: QrActionPanelProps) {
  const [isConfirming, setIsConfirming] = useState(false);

  const noActiveStudents = activeStudentCount === 0;
  const allIssued = pendingEstimate === 0;
  const disabled = classBusy || cooldownSeconds > 0 || noActiveStudents || allIssued;

  const disabledReason = noActiveStudents
    ? "Belum ada siswa aktif di rombelmu."
    : allIssued
      ? "Semua siswa aktif sudah pernah dibuatkan kartu. Untuk kartu yang hilang, gunakan \u201cBuat kartu\u201d pada siswa tersebut."
      : null;

  const handleConfirm = () => {
    setIsConfirming(false);
    onCreateClassCards();
  };

  return (
    <div className="rounded-3xl border border-primary-100 bg-white p-5 shadow-sm">
      <p className="text-sm font-black text-primary-900">Kartu QR Siswa</p>
      <p className="mt-1 text-xs font-semibold text-primary-900/55">
        Akun siswa dibuat otomatis saat siswa ditambahkan. Kartu QR dibuat satu kelas sekaligus untuk
        siswa aktif yang belum pernah punya kartu, atau per siswa (QR hilang atau siswa baru) lewat
        tombol &ldquo;Buat kartu&rdquo; di tabel. Kartu hanya tersimpan di layar ini, jadi cetak sebelum
        menutup halaman.
      </p>

      {regionWarning && (
        <p className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
          {regionWarning}
        </p>
      )}

      <div className="mt-4 rounded-2xl border border-primary-100 bg-primary-50/50 p-4">
        <p className="text-xs font-black text-primary-900">Kartu sekelas</p>
        <p className="mt-1 text-xs font-semibold text-primary-900/60">
          {pendingEstimate === null
            ? "Jumlah siswa yang belum punya kartu belum diketahui; server yang menentukan siapa yang diproses."
            : `Perkiraan siswa aktif yang belum punya kartu: ${pendingEstimate}. Angka pasti ditampilkan setelah kartu dibuat.`}
        </p>
        {disabledReason && (
          <p className="mt-1 text-xs font-semibold text-primary-900/60">{disabledReason}</p>
        )}

        <div className="mt-3 max-w-xs">
          <PrimaryButton type="button" isLoading={classBusy} disabled={disabled} onClick={() => setIsConfirming(true)}>
            {cooldownSeconds > 0 ? `Coba lagi dalam ${cooldownSeconds} detik` : "Buat kartu sekelas"}
          </PrimaryButton>
        </div>

        {isConfirming && (
          <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs font-black text-amber-900">Buat kartu sekelas sekarang?</p>
            <p className="mt-1 text-xs font-semibold text-amber-800">
              Kartu dibuat sekali jalan dan tidak bisa diulang untuk siswa yang sama. Jangan menutup
              halaman sampai kartunya muncul di pratinjau.
            </p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={handleConfirm}
                className="rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-black text-white transition hover:bg-amber-700"
              >
                Ya, buat kartu
              </button>
              <button
                type="button"
                onClick={() => setIsConfirming(false)}
                className="rounded-xl border border-amber-300 px-3.5 py-2 text-xs font-black text-amber-900 transition hover:bg-amber-100"
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenPrintList}
        disabled={!readyToPrintCount}
        className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-primary-200 px-4 py-3 text-sm font-black text-primary-900 transition hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <CiViewList size={18} />
        Kartu siap dicetak ({readyToPrintCount})
      </button>
    </div>
  );
}

export default QrActionPanel;
