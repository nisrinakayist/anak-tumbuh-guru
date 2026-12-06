// Konfigurasi kartu QR siswa.
//
// QR kiri di kartu ("web anakhebat") mengarah ke alamat web aplikasi siswa.
// Isi NEXT_PUBLIC_STUDENT_APP_URL dengan alamat yang benar (https://...). Bila
// kosong, dipakai alamat bawaan di bawah dan pratinjau kartu menampilkan
// pemberitahuan supaya alamat itu diperiksa sebelum dicetak.
const DEFAULT_STUDENT_APP_URL = "https://anakhebat.id";

const configured = (process.env.NEXT_PUBLIC_STUDENT_APP_URL ?? "").trim();

export const STUDENT_APP_URL = configured || DEFAULT_STUDENT_APP_URL;
export const STUDENT_APP_URL_IS_DEFAULT = !configured;
export const STUDENT_APP_LABEL = "web anakhebat";
export const STUDENT_ACCOUNT_LABEL = "akun anak";
