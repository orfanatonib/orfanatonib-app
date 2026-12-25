import { describe, expect, it } from "vitest";
import { AttendanceSheetStatusFilter } from "./constants";
import { AttendanceType, EventCategory } from "./types";
import type { ShelterWithTeamsSheetsDto, TeamPendingsDto } from "./types";
import {
  attendancePeriodValid,
  attendanceTeamPath,
  calculateAttendanceProgress,
  flattenAndFilterHistoryEntries,
  flattenAndFilterPendingEntries,
  getMemberInitials,
  matchesSheetStatus,
  normalizeAttendanceSearch,
  resolveScheduleVenue,
  summarizeHistoryEntries,
  summarizePendingEntries,
} from "./workspace.utils";

const SAMPLE_SHEETS: ShelterWithTeamsSheetsDto[] = [
  {
    shelterId: "s-beta",
    shelterName: "Abrigo Beta",
    totalTeams: 1,
    teams: [
      {
        teamId: "t-beta-1",
        teamNumber: 1,
        teamName: "Equipe 1",
        totalSchedules: 2,
        schedules: [
          {
            scheduleId: "sch-1",
            category: EventCategory.VISIT,
            date: "2026-12-10",
            visitNumber: 1,
            lessonContent: "Parábola do Bom Samaritano",
            totalMembers: 3,
            presentCount: 2,
            absentCount: 1,
            pendingCount: 0,
            attendanceRecords: [
              {
                id: "rec-1",
                type: AttendanceType.PRESENT,
                memberId: "m-1",
                memberName: "João Silva",
                createdAt: "2026-12-10T10:00:00Z",
                updatedAt: "2026-12-10T10:00:00Z",
              },
            ],
          },
          {
            scheduleId: "sch-1",
            category: EventCategory.MEETING,
            date: "2026-12-08",
            visitNumber: 1,
            lessonContent: "Preparação da equipe",
            totalMembers: 3,
            presentCount: 0,
            absentCount: 0,
            pendingCount: 3,
            attendanceRecords: [],
          },
        ],
      },
    ],
  },
  {
    shelterId: "s-alfa",
    shelterName: "Abrigo Alfa",
    totalTeams: 1,
    teams: [
      {
        teamId: "t-alfa-1",
        teamNumber: 2,
        teamName: "Equipe 2",
        totalSchedules: 1,
        schedules: [
          {
            scheduleId: "sch-2",
            category: EventCategory.VISIT,
            date: "2026-12-15",
            visitNumber: 2,
            lessonContent: "Amor ao próximo",
            totalMembers: 2,
            presentCount: 1,
            absentCount: 0,
            pendingCount: 1,
            attendanceRecords: [],
          },
        ],
      },
    ],
  },
];

const SAMPLE_PENDINGS: TeamPendingsDto[] = [
  {
    teamId: "t-beta-1",
    teamName: "Equipe 1",
    shelterName: "Abrigo Beta",
    pendings: [
      {
        scheduleId: "p-2",
        category: EventCategory.VISIT,
        date: "2026-12-12",
        location: "Sala A",
        visitNumber: 2,
        lessonContent: "Lição Beta",
        teamName: "Equipe 1",
        shelterName: "Abrigo Beta",
        totalMembers: 4,
        pendingMembers: [
          {
            memberId: "m-1",
            memberName: "Maria Souza",
            memberEmail: "m1@test",
            role: "member",
          },
        ],
      },
    ],
  },
  {
    teamId: "t-alfa-1",
    teamName: "Equipe 2",
    shelterName: "Abrigo Alfa",
    pendings: [
      {
        scheduleId: "p-1",
        category: EventCategory.MEETING,
        date: "2026-12-05",
        location: "Sala B",
        visitNumber: 1,
        lessonContent: "Reunião Alfa",
        teamName: "Equipe 2",
        shelterName: "Abrigo Alfa",
        totalMembers: 4,
        pendingMembers: [
          {
            memberId: "m-2",
            memberName: "Carlos Lima",
            memberEmail: "m2@test",
            role: "member",
          },
          {
            memberId: "m-3",
            memberName: "Ana Paula",
            memberEmail: "m3@test",
            role: "member",
          },
        ],
      },
    ],
  },
];

describe("attendance navigation and filters", () => {
  it("builds a shareable link that distinguishes meeting and visit", () => {
    expect(attendanceTeamPath("team", "event", EventCategory.MEETING)).toBe(
      "/adm/presenca/equipes/team?evento=event&tipo=meeting",
    );
  });

  it("normalizes accents and extra whitespace", () => {
    expect(normalizeAttendanceSearch("  João  ")).toBe("joao");
  });

  it("rejects a reversed period", () => {
    expect(attendancePeriodValid("2026-11-20", "2026-11-01")).toBe(false);
    expect(attendancePeriodValid("2026-11-01", "2026-11-01")).toBe(true);
  });

  it("classifies sheet status filters accurately", () => {
    const complete = SAMPLE_SHEETS[0].teams[0].schedules[0];
    const emptyPending = SAMPLE_SHEETS[0].teams[0].schedules[1];
    expect(
      matchesSheetStatus(complete, AttendanceSheetStatusFilter.COMPLETE),
    ).toBe(true);
    expect(
      matchesSheetStatus(complete, AttendanceSheetStatusFilter.PENDING),
    ).toBe(false);
    expect(
      matchesSheetStatus(emptyPending, AttendanceSheetStatusFilter.EMPTY),
    ).toBe(true);
    expect(
      matchesSheetStatus(emptyPending, AttendanceSheetStatusFilter.PENDING),
    ).toBe(true);
  });

  it("flattens, filters, sorts, and summarizes history entries", () => {
    const defaultSorted = flattenAndFilterHistoryEntries(SAMPLE_SHEETS, "", {
      shelterId: "",
      category: "",
      status: AttendanceSheetStatusFilter.ALL,
      sort: "date:DESC",
    });
    expect(defaultSorted.map((e) => e.id)).toEqual([
      "sch-2-visit",
      "sch-1-visit",
      "sch-1-meeting",
    ]);
    expect(summarizeHistoryEntries(defaultSorted)).toEqual({
      total: 3,
      visits: 2,
      meetings: 1,
      present: 3,
      absent: 1,
      pending: 4,
    });

    const byMemberAccent = flattenAndFilterHistoryEntries(
      SAMPLE_SHEETS,
      "joao silva",
      {
        shelterId: "",
        category: "",
        status: AttendanceSheetStatusFilter.COMPLETE,
        sort: "shelter:ASC",
      },
    );
    expect(byMemberAccent.map((e) => e.id)).toEqual(["sch-1-visit"]);
  });

  it("flattens, filters, sorts, and summarizes pending entries", () => {
    const oldestFirst = flattenAndFilterPendingEntries(SAMPLE_PENDINGS, "", {
      shelterName: "",
      category: "",
      sort: "date:ASC",
    });
    expect(oldestFirst.map((e) => e.id)).toEqual(["p-1-meeting", "p-2-visit"]);
    expect(summarizePendingEntries(oldestFirst)).toEqual({
      totalEvents: 2,
      totalPendingMarks: 3,
      totalShelters: 2,
    });

    const byPendingMember = flattenAndFilterPendingEntries(
      SAMPLE_PENDINGS,
      "maria",
      {
        shelterName: "Abrigo Beta",
        category: EventCategory.VISIT,
        sort: "pending:DESC",
      },
    );
    expect(byPendingMember.map((e) => e.id)).toEqual(["p-2-visit"]);
  });

  it("extracts member initials cleanly across single, compound, and hyphenated names", () => {
    expect(getMemberInitials("Ana Clara Souza")).toBe("AS");
    expect(getMemberInitials("E2E dupla-membro1")).toBe("EM");
    expect(getMemberInitials("  Lucas  ")).toBe("LU");
    expect(getMemberInitials("   ")).toBe("?");
  });

  it("computes completion and segment percentages safely", () => {
    expect(
      calculateAttendanceProgress({
        total: 0,
        present: 0,
        absent: 0,
        pending: 0,
      }),
    ).toEqual({
      completed: 0,
      completionPercent: 0,
      presentPercent: 0,
      absentPercent: 0,
    });
    expect(
      calculateAttendanceProgress({
        total: 4,
        present: 2,
        absent: 1,
        pending: 1,
      }),
    ).toEqual({
      completed: 3,
      completionPercent: 75,
      presentPercent: 50,
      absentPercent: 25,
    });
  });

  it("formats schedule venue without duplicating identical room and location", () => {
    const base = {
      id: "s-1",
      category: EventCategory.MEETING,
      date: "2026-12-31",
      visitNumber: 1,
      lessonContent: "Lição",
      teamId: "t-1",
      teamNumber: 1,
      shelterName: "Abrigo",
    };
    expect(
      resolveScheduleVenue({
        ...base,
        meetingRoom: "Sala 2",
        location: "Sede",
      }),
    ).toBe("Sala 2 · Sede");
    expect(
      resolveScheduleVenue({
        ...base,
        meetingRoom: "Sala 2",
        location: "Sala 2",
      }),
    ).toBe("Sala 2");
    expect(resolveScheduleVenue(base)).toBe("");
  });
});
