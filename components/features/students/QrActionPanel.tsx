"use client";

import { CiViewList } from "react-icons/ci";

type QrActionPanelProps = {
  readyToPrintCount: number;
  onOpenPrintList: () => void;
};

// Panel info kartu QR. Kartu dibuat per siswa lewat tombol "Buat kartu" di
// tabel; hasilnya (hanya di memori sesi ini) bisa dicetak 4 kartu per lembar A4.
function QrActionPanel({ readyToPrintCount, onOpenPrintList }: QrActionPanelProps) {
  return (
    <div className="rounded-3xl border border-primary-100 bg-white p-5 shadow-sm">
      <p className="text-sm font-black text-primary-900">Kartu QR Siswa</p>
      <p className="mt-1 text-xs font-semibold text-primary-900/55">
        Akun siswa dibuat otomatis saat siswa ditambahkan. Untuk siswa yang QR-nya hilang atau
        siswa baru, klik &ldquo;Buat kartu&rdquo; pada baris siswa tersebut. Membuat kartu baru membuat
        QR lama langsung tidak berlaku. Pembuatan kartu satu kelas sekaligus akan tersedia setelah
        endpoint-nya siap. Kartu hanya tersimpan di layar ini, jadi cetak
        sebelum menutup halaman.
      </p>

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
