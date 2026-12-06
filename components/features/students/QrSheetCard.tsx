type QrSheetCardProps = {
  name: string;
  classLabel: string;
  schoolName: string;
  kecamatan: string | null;
  kabupaten: string | null;
  studentQr: string | null; // QR login siswa (qr_payload)
  webQr: string | null; // QR alamat web aplikasi siswa
  webLabel: string; // tulisan di bawah QR kiri
  accountLabel: string; // tulisan di bawah QR kanan
};

// Ukuran huruf mengecil untuk teks panjang supaya tidak memecah tata letak.
// Nama boleh turun ke baris kedua bila panjang.
const nameSize = (length: number) =>
  length > 38 ? "text-[11pt]" : length > 28 ? "text-[12.5pt]" : "text-[14pt]";
const footerSize = (length: number) =>
  length > 52 ? "text-[7pt]" : length > 34 ? "text-[8pt]" : "text-[9.5pt]";

function QrImage({ src, alt }: { src: string | null; alt: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className="h-[35mm] w-[35mm]" style={{ imageRendering: "pixelated" }} />
  ) : (
    <div className="flex h-[35mm] w-[35mm] items-center justify-center bg-slate-100 text-[8pt] font-bold text-slate-400">
      Membuat QR...
    </div>
  );
}

// Satu kartu laporan kebiasaan, landscape 148,5 x 104,5 mm (seperempat A4
// landscape; 2 kolom x 2 baris per lembar). Susunan dari atas: judul dua baris;
// nama siswa (maksimal dua baris) dan kelas tepat di bawah judul; dua QR
// dihubungkan panah ke kanan (kiri: alamat web, kanan: QR login siswa "akun anak"); garis tebal;
// nama sekolah dan kecamatan - kabupaten. Hitam-putih agar hasil cetak tajam.
// Tanpa NISN, foto, dan logo.
function QrSheetCard({
  name,
  classLabel,
  schoolName,
  kecamatan,
  kabupaten,
  studentQr,
  webQr,
  webLabel,
  accountLabel,
}: QrSheetCardProps) {
  const region = [kecamatan, kabupaten].filter(Boolean).join(" \u2013 ");

  return (
    <div className="qr-card flex h-full w-full flex-col overflow-hidden bg-white px-[9mm] py-[5mm] text-black">
      <div className="text-center font-extrabold leading-tight">
        <p className="text-[15pt] uppercase">Kartu Laporan</p>
        <p className="text-[15pt]">Kebiasaan Anak Hebat</p>
      </div>

      <div className="mt-[2mm] text-center">
        <p className={`font-bold leading-tight [overflow-wrap:anywhere] ${nameSize(name.length)}`}>
          {name}
        </p>
        <p className="text-[11pt] leading-tight [overflow-wrap:anywhere]">{classLabel}</p>
      </div>

      {/* Area QR: sisa tinggi kartu antara nama dan garis tebal. Kedua QR diletakkan di
          tengah area itu (bukan menempel ke atas) supaya jarak atas dan bawahnya seimbang. */}
      <div className="mt-[2.5mm] flex flex-1 flex-col justify-center">
        <div className="flex items-start">
          <div className="flex flex-1 flex-col items-center">
            <QrImage src={webQr} alt="QR alamat web" />
            <p className="mt-[1.5mm] text-[10pt] leading-tight">{webLabel}</p>
          </div>

          {/* Panah ke kanan: pindai QR web dulu, lalu QR akun anak. Sejajar tengah QR. */}
          <div className="flex h-[35mm] w-[14mm] shrink-0 items-center justify-center" aria-hidden="true">
            <svg viewBox="0 0 48 24" className="h-[7mm] w-[13mm]" fill="none">
              <line x1="2" y1="12" x2="34" y2="12" stroke="black" strokeWidth="3.5" strokeLinecap="round" />
              <polygon points="30,3 46,12 30,21" fill="black" />
            </svg>
          </div>

          <div className="flex flex-1 flex-col items-center">
            <QrImage src={studentQr} alt={`QR ${name}`} />
            <p className="mt-[1.5mm] text-[10pt] leading-tight">{accountLabel}</p>
          </div>
        </div>
      </div>

      <div className="mt-[2mm] h-[0.7mm] w-full bg-black" />

      <div className="mt-[2mm] grid grid-cols-2 gap-x-[6mm] font-bold uppercase leading-tight">
        <p className={`[overflow-wrap:anywhere] ${footerSize(schoolName.length)}`}>{schoolName}</p>
        <p className={`[overflow-wrap:anywhere] ${footerSize(region.length)}`}>{region}</p>
      </div>
    </div>
  );
}

export default QrSheetCard;
