import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { getAllPendings } from "../api";
import type {
  PendingForMemberDto,
  TeamPendingsDto,
  TeamVisitReportPendingsDto,
} from "../types";
import type { RootState } from "@/store/slices";
import { UserRole } from "@/store/slices/auth/authSlice";
import { attendancePendingsKeys } from "../pendingKeys";
import { FeatureFlagKeys, useIsFeatureEnabled } from "@/features/feature-flags";

export interface UseAttendancePendingsResult {
  memberPendings: PendingForMemberDto[];
  leaderPendings: TeamPendingsDto[];
  visitReportPendings: TeamVisitReportPendingsDto[];
  leaderPendingsCount: number;
  memberPendingsCount: number;
  visitReportPendingsCount: number;
  loading: boolean;
  error: unknown;
  refetch: () => Promise<unknown>;
}

export function useAttendancePendings(): UseAttendancePendingsResult {
  const { isAuthenticated, user } = useSelector(
    (state: RootState) => state.auth,
  );

  // Pendências de presença e de relatório dependem das flags dos próprios recursos.
  const attendanceEnabled = useIsFeatureEnabled(
    FeatureFlagKeys.ATTENDANCE_CONTROL,
  );
  const visitReportsEnabled = useIsFeatureEnabled(
    FeatureFlagKeys.VISIT_REPORTS,
  );

  const isMember = isAuthenticated && user?.role === UserRole.MEMBER;
  const isLeaderOrAdmin =
    isAuthenticated &&
    (user?.role === UserRole.LEADER || user?.role === UserRole.ADMIN);

  const enabled = isAuthenticated && Boolean(user?.id) && attendanceEnabled;
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: attendancePendingsKeys.user(user?.id ?? ""),
    queryFn: getAllPendings,
    enabled,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });
  const memberPendings =
    enabled && (isMember || user?.role === UserRole.LEADER)
      ? (data?.memberPendings ?? [])
      : [];
  const leaderPendings =
    enabled && isLeaderOrAdmin ? (data?.leaderPendings ?? []) : [];
  const visitReportPendings =
    enabled && isLeaderOrAdmin && visitReportsEnabled
      ? (data?.visitReportPendings ?? [])
      : [];
  const leaderPendingsCount = leaderPendings.reduce(
    (acc, tp) => acc + tp.pendings.length,
    0,
  );
  const memberPendingsCount = memberPendings.length;
  const visitReportPendingsCount = visitReportPendings.reduce(
    (acc, tp) => acc + tp.pendings.length,
    0,
  );

  return {
    memberPendings,
    leaderPendings,
    visitReportPendings,
    leaderPendingsCount,
    memberPendingsCount,
    visitReportPendingsCount,
    loading: isLoading,
    error,
    refetch,
  };
}
