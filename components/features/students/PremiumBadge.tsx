import StatusBadge from "@/components/ui/Badge/StatusBadge";
import { formatShortDate } from "@/lib/utils/date";

type PremiumBadgeProps = {
  isPremium: boolean | null;
  until: string | null;
};

// Penanda status premium siswa (hanya lihat, tanpa kontrol ubah). Tidak ditampilkan
// bila backend belum mengirim statusnya (isPremium null).
function PremiumBadge({ isPremium, until }: PremiumBadgeProps) {
  if (isPremium === null) return null;

  const untilLabel = until ? formatShortDate(until) : null;

  return isPremium ? (
    <StatusBadge label={untilLabel ? `Premium · s.d. ${untilLabel}` : "Premium"} tone="success" />
  ) : (
    <StatusBadge label="Non-premium" tone="muted" />
  );
}

export default PremiumBadge;
