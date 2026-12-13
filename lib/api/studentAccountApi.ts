import { apiRequest } from "@/lib/api/client";
import { getRombelInfoApi, getRombelStudentsApi } from "@/lib/api/classroomApi";
import { resolveRombelId } from "@/lib/api/studentApi";
import { mockUser } from "@/lib/mocks/authMock";
import { mockStudentCredentials } from "@/lib/mocks/studentAccountMock";
import { ApiResult } from "@/lib/types/apiType";
import { ClassQrCardsResult, StudentCredential } from "@/lib/types/studentAccountType";
import { isMockEnabled, mockDelay } from "@/lib/utils/mock";

// Daftar siswa rombel untuk halaman Akun & QR. Backend belum punya endpoint
// status akun/QR per siswa, jadi daftar dibangun dari GET /students dan info
// rombel; status QR hanya diketahui untuk QR yang dibuat pada sesi ini.
export async function getStudentCredentialsApi(): Promise<ApiResult<StudentCredential[]>> {
  if (isMockEnabled()) {
    await mockDelay();
    // Salinan: state Redux dibekukan, sedangkan mock kartu sekelas mengubah daftar sumber.
    return { ok: true, status: 200, data: mockStudentCredentials.map((item) => ({ ...item })) };
  }

  const [info, students] = await Promise.all([getRombelInfoApi(), getRombelStudentsApi()]);
  if (!info.ok) return info;
  if (!students.ok) return students;

  return {
    ok: true,
    status: 200,
    data: students.data.map((student) => ({
      student_id: student.id,
      name: student.fullname,
      nis: student.nisn,
      class_group_name: `${info.data.classGroup.education_level} · ${info.data.classGroup.name}`,
      academic_year: info.data.classGroup.academic_year,
      status: student.status,
      qr_regenerated_at: student.qr_regenerated_at,
    })),
  };
}

// POST /qr-tokens/{studentId}/regenerate -> { qr_payload }.
// PERHATIAN: QR lama milik siswa tersebut langsung tidak berlaku. qr_payload
// hanya dikirim sekali (tidak disimpan backend), jadi harus langsung dipakai.
export async function regenerateQrApi(studentId: number): Promise<ApiResult<{ qr_payload: string }>> {
  if (isMockEnabled()) {
    await mockDelay(300);
    const target = mockStudentCredentials.find((item) => item.student_id === studentId);
    if (target) target.qr_regenerated_at = new Date().toISOString();
    return { ok: true, status: 200, data: { qr_payload: `mock-qr-payload-${studentId}` } };
  }

  return apiRequest<{ qr_payload: string }>(`/qr-tokens/${studentId}/regenerate`, {
    method: "POST",
  });
}

// POST /students/{id}/reset-password: wajib body { new_password } (min. 8 karakter).
export async function resetStudentPasswordApi(
  studentId: number,
  newPassword: string
): Promise<ApiResult<unknown>> {
  if (isMockEnabled()) {
    await mockDelay(300);
    return { ok: true, status: 200, data: null };
  }

  return apiRequest(`/students/${studentId}/reset-password`, {
    method: "POST",
    body: { new_password: newPassword },
  });
}

// POST /rombels/{rombel_id}/qr-cards (tanpa body): buat kartu untuk SEMUA siswa aktif
// di rombel guru yang BELUM pernah punya QR. TIDAK idempoten: setiap panggilan sukses
// membuat token baru dan token mentah tidak disimpan backend, jadi JANGAN diulang
// otomatis. Throttle 5 per menit per akun (429). Respons: no-store.
export async function createClassQrCardsApi(): Promise<ApiResult<ClassQrCardsResult>> {
  if (isMockEnabled()) {
    await mockDelay(600);

    const school = mockUser.school;
    const active = mockStudentCredentials.filter((item) => item.status === "active");
    const pending = active.filter((item) => item.qr_regenerated_at === null);
    const skipped = active.length - pending.length;
    const nowIso = new Date().toISOString();
    pending.forEach((item) => {
      item.qr_regenerated_at = nowIso;
    });

    return {
      ok: true,
      status: 200,
      data: {
        rombel: { id: 1, name: "Cendekia" },
        school: {
          id: school?.id ?? 1,
          name: school?.name ?? "-",
          kecamatan: school?.kecamatan ?? null,
          kabupaten: school?.kabupaten ?? null,
        },
        cards: pending.map((item) => ({
          student_id: item.student_id,
          fullname: item.name,
          qr_payload: `mock-qr-payload-${item.student_id}`,
        })),
        meta: { total: pending.length, skipped_already_issued: skipped },
      },
    };
  }

  const rombel = await resolveRombelId();
  if (!rombel.ok) return rombel;

  // Batas waktu 60 detik: bila lewat, hasilnya TIDAK PASTI (server mungkin sudah membuat
  // kartu), jadi dilaporkan sebagai galat tanpa respons (status 0), tanpa mengulang.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60_000);

  try {
    return await apiRequest<ClassQrCardsResult>(`/rombels/${rombel.data}/qr-cards`, {
      method: "POST",
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return {
        ok: false,
        status: 0,
        error: {
          code: "timeout",
          message: "Permintaan melewati batas waktu 60 detik.",
          details: [],
        },
      };
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
