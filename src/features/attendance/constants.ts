import { EventCategory } from "./types";

export const ATTENDANCE_RECORDS_PAGE_SIZE = 100;
export const ATTENDANCE_MEMBERS_PAGE_SIZE = 12;
export const ATTENDANCE_COMMENT_LIMIT = 500;
export const ATTENDANCE_HISTORY_PAGE_SIZE = 12;
export const ATTENDANCE_TOUCH_SIZE = 44;
export const ATTENDANCE_INITIALS_MAX_CHARS = 2;
export const ATTENDANCE_ROUTE_SKELETON_HEIGHTS = [176, 132, 92, 92] as const;

export const ATTENDANCE_PATHS = {
  root: "/adm/presenca",
  register: "/adm/presenca/lancar",
  history: "/adm/presenca/consultar",
  pending: "/adm/presenca/pendencias",
  teams: "/adm/presenca/equipes",
} as const;

/** Prefixo dos `data-testid` da lista de "Lançar presença" (`-toolbar`, `-loading`, `-cards`, `-card-<id>`...). */
export const ATTENDANCE_LIST_PREFIX = "attendance-register";
export const ATTENDANCE_HISTORY_PREFIX = "attendance-history";
export const ATTENDANCE_PENDINGS_PREFIX = "pendings";

export enum AttendanceSheetStatusFilter {
  ALL = "",
  PENDING = "pending",
  COMPLETE = "complete",
  EMPTY = "empty",
}

export enum AttendanceHistorySortKey {
  DATE = "date",
  CATEGORY = "category",
  SHELTER = "shelter",
  PRESENT = "present",
  PENDING = "pending",
}

export enum AttendancePendingsSortKey {
  DATE = "date",
  CATEGORY = "category",
  SHELTER = "shelter",
  PENDING = "pending",
}

export const ATTENDANCE_HISTORY_DEFAULT_SORT = `${AttendanceHistorySortKey.DATE}:DESC`;
export const ATTENDANCE_PENDINGS_DEFAULT_SORT = `${AttendancePendingsSortKey.DATE}:ASC`;

export const ATTENDANCE_CATEGORY_FILTER_OPTIONS = [
  { value: EventCategory.VISIT, label: "Visitas" },
  { value: EventCategory.MEETING, label: "Reuniões" },
] as const;

export const ATTENDANCE_STATUS_FILTER_OPTIONS = [
  { value: AttendanceSheetStatusFilter.PENDING, label: "Com pendências" },
  { value: AttendanceSheetStatusFilter.COMPLETE, label: "Chamada concluída" },
  { value: AttendanceSheetStatusFilter.EMPTY, label: "Sem registros" },
] as const;

export const ATTENDANCE_HISTORY_SORT_OPTIONS = [
  {
    value: `${AttendanceHistorySortKey.DATE}:DESC`,
    label: "Data (mais recente)",
  },
  {
    value: `${AttendanceHistorySortKey.DATE}:ASC`,
    label: "Data (mais antiga)",
  },
  { value: `${AttendanceHistorySortKey.SHELTER}:ASC`, label: "Abrigo (A–Z)" },
  { value: `${AttendanceHistorySortKey.SHELTER}:DESC`, label: "Abrigo (Z–A)" },
  {
    value: `${AttendanceHistorySortKey.PRESENT}:DESC`,
    label: "Mais presenças",
  },
  {
    value: `${AttendanceHistorySortKey.PENDING}:DESC`,
    label: "Mais pendências",
  },
] as const;

export const ATTENDANCE_PENDINGS_SORT_OPTIONS = [
  {
    value: `${AttendancePendingsSortKey.DATE}:ASC`,
    label: "Data (mais antiga)",
  },
  {
    value: `${AttendancePendingsSortKey.DATE}:DESC`,
    label: "Data (mais recente)",
  },
  { value: `${AttendancePendingsSortKey.SHELTER}:ASC`, label: "Abrigo (A–Z)" },
  { value: `${AttendancePendingsSortKey.SHELTER}:DESC`, label: "Abrigo (Z–A)" },
  {
    value: `${AttendancePendingsSortKey.PENDING}:DESC`,
    label: "Mais membros sem registro",
  },
] as const;
