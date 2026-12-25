import { formatDayBR } from "utils/dateUtils";
import { EventCategory } from "@/features/attendance/types";
import type {
  PendingForLeaderDto,
  PendingForMemberDto,
} from "@/features/attendance/types";
import { UserRole } from "@/store/slices/auth/authSlice";
import { ALERT_TEXTS } from "./constants";
import type {
  ProfileAlert,
  AttendancePendingsProps,
  PendingCounts,
} from "./types";

export function formatScheduleLabel(
  pending: Pick<
    PendingForMemberDto | PendingForLeaderDto,
    "date" | "category" | "visitNumber"
  >,
): string {
  const readableDate = pending.date
    ? formatDayBR(pending.date)
    : ALERT_TEXTS.noDate;
  const kind =
    pending.category === EventCategory.VISIT
      ? ALERT_TEXTS.visit
      : ALERT_TEXTS.meeting;
  return `${kind} #${pending.visitNumber} • ${readableDate}`;
}

export function resolvePendingCounts(
  pendings?: AttendancePendingsProps,
): PendingCounts {
  return {
    member: pendings?.memberPendingsCount || 0,
    leader: pendings?.leaderPendingsCount || 0,
    visitReport: pendings?.visitReportPendingsCount || 0,
  };
}

/** Membro vê só as próprias pendências; líder/admin somam presença da equipe e relatórios. */
export function totalPendingCount(
  counts: PendingCounts,
  role?: UserRole,
): number {
  if (role === UserRole.MEMBER) return counts.member;
  if (role === UserRole.LEADER)
    return counts.member + counts.leader + counts.visitReport;
  return role === UserRole.ADMIN ? counts.leader + counts.visitReport : 0;
}

export function pendingEventsLabel(count: number): string {
  return `${count} evento${count !== 1 ? "s" : ""} aguardando sua presença/falta`;
}

export function isSamePending(
  pending: Pick<PendingForMemberDto, "scheduleId" | "category">,
  scheduleId: string,
  category: EventCategory | null,
): boolean {
  return pending.scheduleId === scheduleId && pending.category === category;
}

export function compactAlerts(alerts: ProfileAlert[]) {
  const profile = alerts.filter((a) => a.id !== "email-verification");
  return [
    ...alerts
      .filter((a) => a.id === "email-verification")
      .map((a) => ({ ...a, message: "Verificar e-mail" })),
    ...(profile.length
      ? [
          {
            ...profile[0],
            message:
              "Completar perfil (" +
              profile.length +
              (profile.length === 1 ? " pendência)" : " pendências)"),
          },
        ]
      : []),
  ];
}
