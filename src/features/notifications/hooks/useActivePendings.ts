import { useAttendancePendings } from "@/features/attendance/hooks";
import { useProfileAlerts } from "@/features/profile/hooks/useProfileAlerts";
export function useActivePendings() {
  const pending = useAttendancePendings();
  const alerts = useProfileAlerts();
  return {
    pending,
    alerts,
    count:
      pending.memberPendingsCount +
      pending.leaderPendingsCount +
      pending.visitReportPendingsCount +
      alerts.length,
  };
}
