export type CardQr = {
  dataUrl: string; // gambar modul QR tanpa quiet zone
  modules: number; // jumlah modul per sisi (bergantung panjang isi QR)
};

type QrSheetCardProps = {
  name: string;
  classLabel: string;
  schoolName: string;
  kecamatan: string | null;
  kabupaten: string | null;
  qr: CardQr | null; // QR akun siswa (qr_payload, unik per siswa)
  webQr: CardQr | null; // QR web (sama di semua kartu)
  webLabel: string; // label di bawah QR web
};

// Ukuran simbol QR (area modul) 3,5 cm, error correction M. Quiet zone 4 modul
// ditambahkan DI LUAR simbol, jadi kotak putih QR sedikit lebih besar dari 3,5 cm.
// Ukuran QR web belum ditetapkan Pemilik; sementara disamakan dengan QR akun.
export const QR_SYMBOL_MM = 35;
const QUIET_ZONE_MODULES = 4;

// Ukuran huruf mengecil untuk teks panjang supaya tidak memecah tata letak.
const nameSize = (length: number) =>
  length > 38 ? "text-[11pt]" : length > 28 ? "text-[12.5pt]" : "text-[13.5pt]";
const footerSize = (length: number) =>
  length > 52 ? "text-[7pt]" : length > 34 ? "text-[8pt]" : "text-[9.5pt]";

function QrImage({ qr, alt }: { qr: CardQr | null; alt: string }) {
  if (!qr) {
    return (
      <div className="flex h-[44mm] w-[44mm] items-center justify-center bg-slate-100 text-[8pt] font-bold text-slate-400">
        Membuat QR...
      </div>
    );
  }

  const quietMm = (QR_SYMBOL_MM / qr.modules) * QUIET_ZONE_MODULES;

  return (
    <div className="bg-white" style={{ padding: `${quietMm}mm` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={qr.dataUrl}
        alt={alt}
        style={{ width: `${QR_SYMBOL_MM}mm`, height: `${QR_SYMBOL_MM}mm`, imageRendering: "pixelated" }}
      />
    </div>
  );
}

// Satu kartu laporan kebiasaan, landscape 148,5 x 104,5 mm (seperempat A4
// landscape; 2 kolom x 2 baris per lembar). Susunan sesuai KARTU-02: judul; dua QR
// berdampingan dipisah garis tegak (kiri: QR web berlabel, kanan: QR akun siswa dengan
// nama dan kelas di bawahnya); garis tebal; footer nama SD serta kecamatan - kabupaten.
// Hitam-putih. Tanpa NISN, foto, logo, tanda panah, dan teks alamat web.
function QrSheetCard({
  name,
  classLabel,
  schoolName,
  kecamatan,
  kabupaten,
  qr,
  webQr,
  webLabel,
}: QrSheetCardProps) {
  const region = [kecamatan, kabupaten].filter(Boolean).join(" \u2013 ");

  return (
    <div className="qr-card flex h-full w-full flex-col overflow-hidden bg-white px-[9mm] py-[5mm] text-black">
      <div className="text-center font-extrabold leading-tight">
        <p className="text-[13pt] uppercase">Kartu Laporan</p>
        <p className="text-[13pt]">Kebiasaan Anak Hebat</p>
      </div>

      {/* Sisa tinggi kartu: baris QR diletakkan di tengahnya supaya jarak atas dan bawah seimbang. */}
      <div className="mt-[1.5mm] flex flex-1 flex-col justify-center">
        <div className="flex items-stretch">
          <div className="flex flex-1 flex-col items-center">
            <QrImage qr={webQr} alt="QR web anakhebat" />
            <p className="mt-[1mm] text-[10pt] leading-tight">{webLabel}</p>
          </div>

          <div className="w-[0.5mm] shrink-0 bg-black" />

          <div className="flex flex-1 flex-col items-center px-[1mm] text-center">
            <QrImage qr={qr} alt={`QR ${name}`} />
            <p
              className={`mt-[1mm] font-semibold leading-tight [overflow-wrap:anywhere] ${nameSize(name.length)}`}
            >
              {name}
            </p>
            <p className="text-[10.5pt] leading-tight [overflow-wrap:anywhere]">{classLabel}</p>
          </div>
        </div>
      </div>

      <div className="mt-[1mm] h-[0.7mm] w-full bg-black" />

      <div className="mt-[2mm] grid grid-cols-2 gap-x-[6mm] font-bold uppercase leading-tight">
        <p className={`[overflow-wrap:anywhere] ${footerSize(schoolName.length)}`}>{schoolName}</p>
        <p className={`[overflow-wrap:anywhere] ${footerSize(region.length)}`}>{region}</p>
      </div>
    </div>
  );
}

export default QrSheetCard;
