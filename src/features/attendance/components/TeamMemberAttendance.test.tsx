import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getOccurrenceAttendance, registerTeamAttendance } from "../api";
import { EventCategory } from "../types";
import type {
  ShelterWithTeamsDto,
  TeamScheduleDto,
  TeamWithMembersDto,
} from "../types";
import TeamMemberAttendance from "./TeamMemberAttendance";

vi.mock("../api", () => ({
  getOccurrenceAttendance: vi.fn(),
  registerTeamAttendance: vi.fn(),
}));

const SHELTER: ShelterWithTeamsDto = {
  shelterId: "shelter-1",
  shelterName: "Abrigo Esperança",
  teams: [],
};

const SCHEDULES: TeamScheduleDto[] = [
  {
    id: "event-1",
    category: EventCategory.MEETING,
    date: "2026-12-31",
    meetingDate: "2026-12-31",
    visitNumber: 5,
    lessonContent: "Planejamento anual",
    meetingRoom: "Sala 3",
    location: "Sede NIB",
    teamId: "team-1",
    teamNumber: 1,
    shelterName: "Abrigo Esperança",
  },
  {
    id: "event-1",
    category: EventCategory.VISIT,
    date: "2026-12-30",
    visitDate: "2026-12-30",
    visitNumber: 5,
    lessonContent: "Planejamento anual",
    location: "Abrigo Esperança",
    teamId: "team-1",
    teamNumber: 1,
    shelterName: "Abrigo Esperança",
  },
];

const POPULATED_TEAM: TeamWithMembersDto = {
  teamId: "team-1",
  teamNumber: 1,
  description: "Equipe Sábado Manhã",
  members: [
    { id: "m-1", name: "Ana Clara", role: "member" },
    { id: "m-2", name: "Bruno Costa", role: "member" },
  ],
};

const EMPTY_TEAM: TeamWithMembersDto = {
  teamId: "team-empty",
  teamNumber: 2,
  members: [],
};

afterEach(cleanup);

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getOccurrenceAttendance).mockResolvedValue([]);
});

describe("TeamMemberAttendance layout and states", () => {
  it("renders a clean empty-team card without roster toolbar or save bar when team has no members", async () => {
    const onBack = vi.fn();
    render(
      <MemoryRouter initialEntries={["/?evento=event-1&tipo=meeting"]}>
        <TeamMemberAttendance
          shelter={SHELTER}
          team={EMPTY_TEAM}
          schedules={SCHEDULES}
          onBack={onBack}
          onAttendanceRegistered={vi.fn()}
        />
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(
        screen.getByTestId("team-attendance-no-members"),
      ).toBeInTheDocument(),
    );
    expect(
      screen.getByTestId("team-attendance-selected-event"),
    ).toHaveTextContent("Planejamento anual");
    expect(
      screen.queryByTestId("team-attendance-toolbar"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("team-attendance-save-bar"),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Escolher outra equipe" }),
    );
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("renders event summary, progress bar, member cards, search filter, and save bar for populated teams", async () => {
    render(
      <MemoryRouter initialEntries={["/?evento=event-1&tipo=meeting"]}>
        <TeamMemberAttendance
          shelter={SHELTER}
          team={POPULATED_TEAM}
          schedules={SCHEDULES}
          onBack={vi.fn()}
          onAttendanceRegistered={vi.fn()}
        />
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(screen.getByTestId("team-attendance-toolbar")).toBeInTheDocument(),
    );

    expect(
      screen.getByTestId("team-attendance-selected-event"),
    ).toHaveTextContent("Sala 3 · Sede NIB");
    expect(
      screen.getByTestId("team-attendance-pending-count"),
    ).toHaveTextContent("2 por marcar");
    expect(screen.getByTestId("team-attendance-progress")).toHaveTextContent(
      "0%",
    );

    const anaCard = screen.getByTestId("team-attendance-member-m-1");
    fireEvent.click(
      anaCard.querySelector('button[value="present"]') as HTMLButtonElement,
    );
    expect(
      screen.getByTestId("team-attendance-present-count"),
    ).toHaveTextContent("1 presente");
    expect(screen.getByTestId("team-attendance-progress")).toHaveTextContent(
      "50%",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Marcar pendentes como presentes" }),
    );
    expect(
      screen.getByTestId("team-attendance-present-count"),
    ).toHaveTextContent("2 presentes");
    expect(
      screen.getByTestId("team-attendance-pending-count"),
    ).toHaveTextContent("0 por marcar");
    expect(screen.getByTestId("team-attendance-submit")).toBeEnabled();

    const searchInput = screen.getByRole("textbox", { name: "Buscar membro" });
    fireEvent.change(searchInput, { target: { value: "inexistente" } });
    expect(screen.getByTestId("team-attendance-no-members")).toHaveTextContent(
      "Nenhum membro corresponde à busca.",
    );
    fireEvent.click(screen.getByTestId("team-attendance-search-clear"));
    expect(screen.getByTestId("team-attendance-roster")).toBeInTheDocument();

    expect(registerTeamAttendance).not.toHaveBeenCalled();
  });
});
