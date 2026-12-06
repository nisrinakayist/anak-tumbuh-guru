"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import QRCode from "qrcode";
import JSZip from "jszip";
import { CiViewList, CiExport } from "react-icons/ci";
import { CardSchoolInfo, PrintableQr } from "@/lib/types/studentAccountType";
import QrSheetCard from "@/components/features/students/QrSheetCard";
import {
  STUDENT_ACCOUNT_LABEL,
  STUDENT_APP_LABEL,
  STUDENT_APP_URL,
} from "@/lib/constants/cardConfig";

type QrPrintModalProps = {
  items: PrintableQr[];
  school: CardSchoolInfo;
  // Kartu yang tercentang saat modal dibuka (kartu satuan yang baru dibuat).
  initialSelectedIds: number[];
  onClose: () => void;
  onClear: () => void;
};

const CARDS_PER_SHEET = 4;

const chunk = <T,>(list: T[], size: number): T[][] => {
  const result: T[][] = [];
  for (let i = 0; i < list.length; i += size) result.push(list.slice(i, i + size));
  return result;
};

// Pratinjau dan cetak kartu QR: 4 kartu per lembar A4 (2 x 2). Isi QR =
// qr_payload dari POST /qr-tokens/{id}/regenerate (nilai yang dibaca
// POST /auth/login/student/qr). qr_payload hanya ada di memori halaman:
// tidak ditulis ke storage, URL, maupun console.
function QrPrintModal({ items, school, initialSelectedIds, onClose, onClear }: QrPrintModalProps) {
  const [selectedIds, setSelectedIds] = useState<number[]>(initialSelectedIds);
  const [qrDataUrls, setQrDataUrls] = useState<Record<number, string>>({});
  const [webQr, setWebQr] = useState<string | null>(null);
  const [isZipping, setIsZipping] = useState(false);

  // Generate QR sekali (resolusi tinggi, error correction M, quiet zone 4 modul)
  // lalu dipakai ulang untuk pratinjau, cetak, dan unduhan.
  useEffect(() => {
    let cancelled = false;

    Promise.all(
      items.map(async (item) => {
        const dataUrl = await QRCode.toDataURL(item.qr_payload, {
          errorCorrectionLevel: "M",
          margin: 4,
          width: 600,
        });
        return [item.student_id, dataUrl] as const;
      })
    ).then((entries) => {
      if (cancelled) return;
      setQrDataUrls(Object.fromEntries(entries));
    });

    return () => {
      cancelled = true;
    };
  }, [items]);

  // QR alamat web aplikasi siswa (sama untuk semua kartu).
  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(STUDENT_APP_URL, { errorCorrectionLevel: "M", margin: 4, width: 600 }).then(
      (dataUrl) => {
        if (!cancelled) setWebQr(dataUrl);
      }
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedItems = useMemo(
    () => items.filter((item) => selectedIds.includes(item.student_id)),
    [items, selectedIds]
  );
  const sheets = useMemo(() => chunk(selectedItems, CARDS_PER_SHEET), [selectedItems]);
  const allReady = Boolean(webQr) && selectedItems.every((item) => qrDataUrls[item.student_id]);

  const toggle = (studentId: number) =>
    setSelectedIds((current) =>
      current.includes(studentId) ? current.filter((id) => id !== studentId) : [...current, studentId]
    );

  const fileNameOf = (item: PrintableQr) =>
    `qr-${item.nis}-${item.name.replace(/\s+/g, "-").toLowerCase()}.png`;

  const handleDownloadZip = async () => {
    setIsZipping(true);
    try {
      const zip = new JSZip();
      selectedItems.forEach((item) => {
        const dataUrl = qrDataUrls[item.student_id];
        if (dataUrl) zip.file(fileNameOf(item), dataUrl.split(",")[1], { base64: true });
      });

      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "qr-siswa.zip";
      anchor.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsZipping(false);
    }
  };

  // Modal dirender lewat portal di <body> (class qr-print-root) supaya saat
  // dicetak semua elemen halaman lain disembunyikan (lihat app/globals.css).
  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="qr-print-root fixed inset-0 z-50 flex items-center justify-center bg-primary-900/50 p-4 backdrop-blur-sm print:static print:block print:bg-white print:p-0 print:backdrop-blur-none">
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-[2rem] bg-white shadow-2xl print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:shadow-none">
        {/* ------------------------------------------------ toolbar (tidak ikut cetak) */}
        <div className="space-y-3 border-b border-primary-50 px-5 py-4 print:hidden">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-primary-500">
                Akun &amp; QR Siswa
              </p>
              <h2 className="mt-1 text-lg font-black text-primary-900">
                Pratinjau Kartu ({selectedItems.length} kartu, {sheets.length} lembar A4 landscape)
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadZip}
                disabled={isZipping || !selectedItems.length || !allReady}
                className="inline-flex items-center gap-1.5 rounded-xl border border-primary-200 px-3.5 py-2.5 text-xs font-black text-primary-900 transition hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <CiExport size={16} />
                {isZipping ? "Menyiapkan..." : "Unduh QR (ZIP)"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                disabled={!selectedItems.length || !allReady}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary-500 px-4 py-2.5 text-xs font-black text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <CiViewList size={16} />
                Cetak
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-2 text-primary-900/50 transition hover:bg-primary-50"
                aria-label="Tutup"
              >
                ×
              </button>
            </div>
          </div>

          <p className="rounded-2xl border border-red-100 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
            Kartu ini adalah kunci masuk siswa. Bagikan hanya ke siswa yang bersangkutan.
          </p>
          {(!school.kecamatan || !school.kabupaten) && (
            <p className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
              Nama {[!school.kecamatan && "kecamatan", !school.kabupaten && "kabupaten/kota"]
                .filter(Boolean)
                .join(" dan ")}{" "}
              sekolah belum diisi. Kartu tetap bisa dicetak tanpa bagian yang kosong; minta Super
              Admin melengkapinya.
            </p>
          )}
          <div className="rounded-2xl border border-primary-100 bg-primary-50/60 px-3 py-2 text-xs font-semibold text-primary-900/70">
            <p className="font-black text-primary-900">Cara memakai kartu</p>
            <ol className="mt-1 list-decimal space-y-0.5 pl-4">
              <li>
                Pindai QR kiri (&ldquo;{STUDENT_APP_LABEL}&rdquo;) dengan kamera HP untuk membuka
                web Anak Hebat di{" "}
                <span className="font-black text-primary-900">{STUDENT_APP_URL}</span>.
              </li>
              <li>
                Di halaman itu, pindai QR kanan (&ldquo;{STUDENT_ACCOUNT_LABEL}&rdquo;) untuk masuk
                ke akun anak tanpa mengetik NISN dan password.
              </li>
            </ol>
          </div>
          <p className="text-xs font-semibold text-primary-900/55">
            Untuk menyimpan PDF: tekan Cetak, lalu pilih Tujuan &rarr; Simpan sebagai PDF. Pastikan
            ukuran kertas A4 (orientasi landscape mengikuti kartu) dan skala 100% (bukan
            &ldquo;Sesuaikan&rdquo;).
          </p>
        </div>

        {/* ------------------------------------------------ daftar + lembar */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row print:block print:overflow-visible">
          <div className="shrink-0 space-y-1 border-b border-primary-50 p-4 md:w-72 md:border-b-0 md:border-r print:hidden">
            <p className="mb-2 text-xs font-black text-primary-900">Kartu yang dicetak</p>
            {items.map((item) => (
              <label
                key={item.student_id}
                className="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-2 text-xs font-semibold text-primary-900 hover:bg-primary-50"
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-primary-500"
                  checked={selectedIds.includes(item.student_id)}
                  onChange={() => toggle(item.student_id)}
                />
                <span className="min-w-0 flex-1 truncate">{item.name}</span>
              </label>
            ))}
            <div className="pt-3">
              <button
                type="button"
                onClick={() => {
                  onClear();
                  onClose();
                }}
                className="w-full rounded-xl border border-red-100 px-3 py-2 text-[11px] font-black text-red-600 transition hover:bg-red-50"
              >
                Hapus kartu dari layar
              </button>
              <p className="mt-1 text-[10px] font-semibold text-primary-900/45">
                QR juga otomatis terhapus dari memori saat halaman ditutup.
              </p>
            </div>
          </div>

          <div className="flex flex-1 flex-wrap content-start justify-center gap-6 bg-slate-100 p-5 print:block print:bg-white print:p-0">
            {sheets.map((sheet, index) => (
              <div key={index} className="qr-sheet-wrap">
                <div className="qr-sheet">
                  {sheet.map((item) => (
                    <QrSheetCard
                      key={item.student_id}
                      name={item.name}
                      classLabel={item.class_label}
                      schoolName={school.schoolName}
                      kecamatan={school.kecamatan}
                      kabupaten={school.kabupaten}
                      studentQr={qrDataUrls[item.student_id] ?? null}
                      webQr={webQr}
                      webLabel={STUDENT_APP_LABEL}
                      accountLabel={STUDENT_ACCOUNT_LABEL}
                    />
                  ))}
                </div>
              </div>
            ))}

            {!sheets.length && (
              <p className="p-10 text-sm font-semibold text-primary-900/50 print:hidden">
                Pilih minimal satu kartu untuk dicetak.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default QrPrintModal;
