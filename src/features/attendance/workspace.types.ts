import type {
  AttendanceType,
  EventCategory,
  PendingForLeaderDto,
  ScheduleWithAttendanceDto,
  ShelterWithTeamsDto,
  ShelterWithTeamsSheetsDto,
  SheltersTeamsMembersResponse,
  TeamMemberDto,
  TeamPendingsDto,
  TeamScheduleDto,
  TeamWithMembersDto,
  TeamWithSchedulesDto,
} from "./types";

export enum AttendanceView {
  Register = "register",
  History = "list",
}

export interface AttendanceRow {
  member: TeamMemberDto;
  type: AttendanceType | null;
  comment: string;
}

export interface UseTeamAttendanceProps {
  team: TeamWithMembersDto;
  schedules: TeamScheduleDto[];
  onAttendanceRegistered: () => void;
}

export interface TeamAttendanceProps extends UseTeamAttendanceProps {
  shelter: ShelterWithTeamsDto;
  loadingSchedules?: boolean;
  onBack: () => void;
  onBusyChange?: (busy: boolean) => void;
}

export interface AttendanceMemberRowProps {
  row: AttendanceRow;
  disabled: boolean;
  onTypeChange: (type: AttendanceType) => void;
  onCommentChange: (comment: string) => void;
}

export interface AttendanceTeamSelectionProps {
  data: SheltersTeamsMembersResponse;
  onTeamSelect: (
    shelter: ShelterWithTeamsDto,
    team: TeamWithMembersDto,
  ) => void;
  onBack?: () => void;
}

export interface AttendanceSelection {
  shelter: ShelterWithTeamsDto;
  team: TeamWithMembersDto;
  schedules: TeamScheduleDto[];
}

export interface AttendanceOccurrenceQuery {
  scheduleId: string;
  teamId: string;
  category: EventCategory;
}

export interface AttendanceResourceState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export interface AttendanceLayoutContext {
  setBusy: (busy: boolean) => void;
}

export interface AttendanceSelectOption {
  value: string;
  label: string;
}

export interface AttendanceHistoryEntry {
  id: string;
  shelter: ShelterWithTeamsSheetsDto;
  team: TeamWithSchedulesDto;
  schedule: ScheduleWithAttendanceDto;
}

export interface AttendanceHistoryFilters {
  shelterId: string;
  category: string;
  status: string;
  sort: string;
  [key: string]: string;
}

export interface AttendanceHistorySummary {
  total: number;
  visits: number;
  meetings: number;
  present: number;
  absent: number;
  pending: number;
}

export interface AttendancePendingEntry {
  id: string;
  team: TeamPendingsDto;
  pending: PendingForLeaderDto;
}

export interface AttendancePendingFilters {
  shelterName: string;
  category: string;
  sort: string;
  [key: string]: string;
}

export interface AttendancePendingsSummary {
  totalEvents: number;
  totalPendingMarks: number;
  totalShelters: number;
}

export interface AttendanceCounts {
  total: number;
  present: number;
  absent: number;
  pending: number;
}

export interface AttendanceProgressMetrics {
  completed: number;
  completionPercent: number;
  presentPercent: number;
  absentPercent: number;
}
