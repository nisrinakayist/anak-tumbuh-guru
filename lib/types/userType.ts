import { UserRole } from "@/lib/constants/role";

// school pada GET /auth/me (Teacher dan Headmaster): {id, name, kecamatan, kabupaten}.
// kecamatan/kabupaten berupa string atau null (kunci selalu ada di respons final;
// opsional di sini agar respons lama tanpa kunci itu tidak merusak aplikasi).
// Kabupaten sudah lengkap dengan jenisnya (mis. "Kabupaten Bandung"), tampilkan apa adanya.
export type UserSchool = {
  id: number;
  name: string;
  kecamatan?: string | null;
  kabupaten?: string | null;
};

// Bentuk GET /auth/me untuk Guru (juga dipakai sebagai user di Redux).
// Login hanya mengembalikan id, role, name; sisanya diambil dari /auth/me.
export type User = {
  id: number;
  role: UserRole;
  name: string | null;
  nip: string | null;
  school: UserSchool | null;
};
