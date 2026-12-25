import { splitSort } from "@/components/common/admin-shell/listQuery";
import {
  ATTENDANCE_HISTORY_DEFAULT_SORT,
  ATTENDANCE_INITIALS_MAX_CHARS,
  ATTENDANCE_PENDINGS_DEFAULT_SORT,
  AttendanceHistorySortKey,
  AttendancePendingsSortKey,
  AttendanceSheetStatusFilter,
} from "./constants";
import { AttendanceType, EventCategory } from "./types";
import type {
  AttendanceResponseDto,
  PendingForMemberDto,
  PeriodQuery,
  ScheduleWithAttendanceDto,
  ShelterWithTeamsSheetsDto,
  TeamMemberDto,
  TeamPendingsDto,
  TeamScheduleDto,
} from "./types";
import type {
  AttendanceCounts,
  AttendanceHistoryEntry,
  AttendanceHistoryFilters,
  AttendanceHistorySummary,
  AttendancePendingEntry,
  AttendancePendingFilters,
  AttendancePendingsSummary,
  AttendanceProgressMetrics,
  AttendanceRow,
  AttendanceSelectOption,
} from "./workspace.types";

export const normalizeAttendanceSearch = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("pt-BR");

export const buildAttendanceRows = (
  members: TeamMemberDto[],
  records: AttendanceResponseDto[],
): Record<string, AttendanceRow> =>
  Object.fromEntries(
    members.map((member) => {
      const record = records.find((item) => item.memberId === member.id);
      return [
        member.id,
        { member, type: record?.type ?? null, comment: record?.comment ?? "" },
      ];
    }),
  );

export const attendanceSnapshot = (
  rows: Record<string, AttendanceRow>,
): string =>
  JSON.stringify(
    Object.values(rows)
      .map((row) => [row.member.id, row.type, row.comment])
      .sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
  );

export const schedulesForCategory = (
  schedules: TeamScheduleDto[],
  category: EventCategory,
): TeamScheduleDto[] =>
  schedules.filter((schedule) => schedule.category === category);

export const countAttendanceRows = (rows: Record<string, AttendanceRow>) => {
  const values = Object.values(rows);
  return {
    total: values.length,
    present: values.filter((row) => row.type === AttendanceType.PRESENT).length,
    absent: values.filter((row) => row.type === AttendanceType.ABSENT).length,
    pending: values.filter((row) => row.type === null).length,
  };
};

export const attendanceTeamPath = (
  teamId: string,
  scheduleId?: string,
  category?: EventCategory,
): string => {
  const query = new URLSearchParams();
  if (scheduleId) query.set("evento", scheduleId);
  if (category) query.set("tipo", category);
  return `/adm/presenca/equipes/${encodeURIComponent(teamId)}${query.size ? `?${query}` : ""}`;
};

export const currentAttendanceMonth = (): PeriodQuery => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const lastDay = new Date(year, today.getMonth() + 1, 0).getDate();
  return {
    startDate: `${year}-${month}-01`,
    endDate: `${year}-${month}-${lastDay}`,
  };
};

export const attendancePeriodValid = (start: string, end: string): boolean =>
  !start || !end || start <= end;

export const pendingToSchedule = (
  pending: PendingForMemberDto,
): TeamScheduleDto => ({
  id: pending.scheduleId,
  category: pending.category,
  date: pending.date,
  visitNumber: pending.visitNumber,
  lessonContent: pending.lessonContent,
  location: pending.location,
  teamId: pending.teamId,
  teamNumber: pending.teamNumber,
  teamName: pending.teamName,
  shelterName: pending.shelterName,
  visitDate:
    pending.category === EventCategory.VISIT ? pending.date : undefined,
  meetingDate:
    pending.category === EventCategory.MEETING ? pending.date : undefined,
});

export const matchesSheetStatus = (
  schedule: ScheduleWithAttendanceDto,
  status: string,
): boolean => {
  if (!status || status === AttendanceSheetStatusFilter.ALL) return true;
  const recorded = schedule.presentCount + schedule.absentCount;
  if (status === AttendanceSheetStatusFilter.PENDING) {
    return schedule.pendingCount > 0;
  }
  if (status === AttendanceSheetStatusFilter.COMPLETE) {
    return schedule.pendingCount === 0 && recorded > 0;
  }
  if (status === AttendanceSheetStatusFilter.EMPTY) {
    return recorded === 0;
  }
  return true;
};

const compareHistoryEntries = (
  a: AttendanceHistoryEntry,
  b: AttendanceHistoryEntry,
  sort: string,
): number => {
  const { sortBy, order } = splitSort(sort || ATTENDANCE_HISTORY_DEFAULT_SORT);
  const dir = order === "ASC" ? 1 : -1;
  let diff = 0;

  if (sortBy === AttendanceHistorySortKey.SHELTER) {
    diff =
      a.shelter.shelterName.localeCompare(b.shelter.shelterName, "pt-BR") ||
      a.team.teamNumber - b.team.teamNumber;
  } else if (sortBy === AttendanceHistorySortKey.CATEGORY) {
    diff = a.schedule.category.localeCompare(b.schedule.category);
  } else if (sortBy === AttendanceHistorySortKey.PRESENT) {
    diff = a.schedule.presentCount - b.schedule.presentCount;
  } else if (sortBy === AttendanceHistorySortKey.PENDING) {
    diff = a.schedule.pendingCount - b.schedule.pendingCount;
  } else {
    diff = a.schedule.date.localeCompare(b.schedule.date);
  }

  if (diff !== 0) return diff * dir;
  return (
    b.schedule.date.localeCompare(a.schedule.date) ||
    a.shelter.shelterName.localeCompare(b.shelter.shelterName, "pt-BR") ||
    a.team.teamNumber - b.team.teamNumber ||
    a.id.localeCompare(b.id)
  );
};

export const extractHistoryShelterOptions = (
  shelters: ShelterWithTeamsSheetsDto[],
): AttendanceSelectOption[] =>
  [...new Map(shelters.map((s) => [s.shelterId, s.shelterName])).entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));

export const flattenAndFilterHistoryEntries = (
  shelters: ShelterWithTeamsSheetsDto[],
  search: string,
  filters: AttendanceHistoryFilters,
): AttendanceHistoryEntry[] => {
  const needle = normalizeAttendanceSearch(search);
  return shelters
    .filter(
      (shelter) =>
        !filters.shelterId || shelter.shelterId === filters.shelterId,
    )
    .flatMap((shelter) =>
      shelter.teams.flatMap((team) =>
        team.schedules.map((schedule) => ({
          id: `${schedule.scheduleId}-${schedule.category}`,
          shelter,
          team,
          schedule,
        })),
      ),
    )
    .filter(({ shelter, team, schedule }) => {
      if (filters.category && schedule.category !== filters.category)
        return false;
      if (!matchesSheetStatus(schedule, filters.status)) return false;
      if (!needle) return true;
      const membersText = schedule.attendanceRecords
        .map((record) => record.memberName)
        .join(" ");
      const haystack = normalizeAttendanceSearch(
        `${shelter.shelterName} Equipe ${team.teamNumber} ${team.teamName ?? ""} ${schedule.lessonContent ?? ""} ${schedule.location ?? ""} ${schedule.meetingRoom ?? ""} ${membersText}`,
      );
      return haystack.includes(needle);
    })
    .sort((a, b) => compareHistoryEntries(a, b, filters.sort));
};

export const summarizeHistoryEntries = (
  entries: AttendanceHistoryEntry[],
): AttendanceHistorySummary =>
  entries.reduce<AttendanceHistorySummary>(
    (acc, { schedule }) => ({
      total: acc.total + 1,
      visits: acc.visits + (schedule.category === EventCategory.VISIT ? 1 : 0),
      meetings:
        acc.meetings + (schedule.category === EventCategory.MEETING ? 1 : 0),
      present: acc.present + schedule.presentCount,
      absent: acc.absent + schedule.absentCount,
      pending: acc.pending + schedule.pendingCount,
    }),
    { total: 0, visits: 0, meetings: 0, present: 0, absent: 0, pending: 0 },
  );

const comparePendingEntries = (
  a: AttendancePendingEntry,
  b: AttendancePendingEntry,
  sort: string,
): number => {
  const { sortBy, order } = splitSort(sort || ATTENDANCE_PENDINGS_DEFAULT_SORT);
  const dir = order === "ASC" ? 1 : -1;
  let diff = 0;

  if (sortBy === AttendancePendingsSortKey.SHELTER) {
    diff =
      a.team.shelterName.localeCompare(b.team.shelterName, "pt-BR") ||
      a.team.teamName.localeCompare(b.team.teamName, "pt-BR");
  } else if (sortBy === AttendancePendingsSortKey.CATEGORY) {
    diff = a.pending.category.localeCompare(b.pending.category);
  } else if (sortBy === AttendancePendingsSortKey.PENDING) {
    diff = a.pending.pendingMembers.length - b.pending.pendingMembers.length;
  } else {
    diff = a.pending.date.localeCompare(b.pending.date);
  }

  if (diff !== 0) return diff * dir;
  return (
    a.pending.date.localeCompare(b.pending.date) ||
    a.team.shelterName.localeCompare(b.team.shelterName, "pt-BR") ||
    a.id.localeCompare(b.id)
  );
};

export const extractPendingShelterOptions = (
  teams: TeamPendingsDto[],
): AttendanceSelectOption[] =>
  [...new Set(teams.map((team) => team.shelterName))]
    .sort((a, b) => a.localeCompare(b, "pt-BR"))
    .map((name) => ({ value: name, label: name }));

export const flattenAndFilterPendingEntries = (
  teams: TeamPendingsDto[],
  search: string,
  filters: AttendancePendingFilters,
): AttendancePendingEntry[] => {
  const needle = normalizeAttendanceSearch(search);
  return teams
    .filter(
      (team) =>
        !filters.shelterName || team.shelterName === filters.shelterName,
    )
    .flatMap((team) =>
      team.pendings.map((pending) => ({
        id: `${pending.scheduleId}-${pending.category}`,
        team,
        pending,
      })),
    )
    .filter(({ team, pending }) => {
      if (filters.category && pending.category !== filters.category)
        return false;
      if (!needle) return true;
      const pendingNames = pending.pendingMembers
        .map((m) => m.memberName)
        .join(" ");
      const haystack = normalizeAttendanceSearch(
        `${team.shelterName} ${team.teamName} ${pending.lessonContent ?? ""} ${pending.location ?? ""} ${pendingNames}`,
      );
      return haystack.includes(needle);
    })
    .sort((a, b) => comparePendingEntries(a, b, filters.sort));
};

export const summarizePendingEntries = (
  entries: AttendancePendingEntry[],
): AttendancePendingsSummary => {
  const shelters = new Set<string>();
  let totalPendingMarks = 0;
  for (const entry of entries) {
    shelters.add(entry.team.shelterName);
    totalPendingMarks += entry.pending.pendingMembers.length;
  }
  return {
    totalEvents: entries.length,
    totalPendingMarks,
    totalShelters: shelters.size,
  };
};

export const getMemberInitials = (name: string): string => {
  const tokens = name
    .trim()
    .split(/[\s-]+/)
    .map((part) => part.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ0-9]/g, ""))
    .filter(Boolean);
  if (tokens.length === 0) return "?";
  if (tokens.length === 1) {
    return tokens[0]
      .slice(0, ATTENDANCE_INITIALS_MAX_CHARS)
      .toLocaleUpperCase("pt-BR");
  }
  return (tokens[0][0] + tokens[tokens.length - 1][0]).toLocaleUpperCase(
    "pt-BR",
  );
};

export const calculateAttendanceProgress = (
  counts: AttendanceCounts,
): AttendanceProgressMetrics => {
  if (counts.total <= 0) {
    return {
      completed: 0,
      completionPercent: 0,
      presentPercent: 0,
      absentPercent: 0,
    };
  }
  const completed = counts.present + counts.absent;
  return {
    completed,
    completionPercent: Math.round((completed / counts.total) * 100),
    presentPercent: (counts.present / counts.total) * 100,
    absentPercent: (counts.absent / counts.total) * 100,
  };
};

export const resolveScheduleVenue = (schedule: TeamScheduleDto): string => {
  const room = schedule.meetingRoom?.trim() ?? "";
  const location = schedule.location?.trim() ?? "";
  if (room && location && room !== location) return `${room} · ${location}`;
  return room || location;
};
