vi.mock("@/config/axiosConfig", () => ({ default: {} }));
import { QueryClientProvider } from "@tanstack/react-query";
import {
  render,
  screen,
  renderHook,
  waitFor,
  fireEvent,
  cleanup,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi, afterEach } from "vitest";
import { queryClient } from "@/config/queryClient";
import { useAttendancePendings } from "@/features/attendance/hooks/useAttendancePendings";
import { invalidateAttendancePendings } from "@/features/attendance/pendingKeys";
import CompleteProfileAlert from "@/components/NavBar/CompleteProfileAlert";
import { NotificationsCenterPage } from "./pages/NotificationsCenterPage";
import { useInboxAccess } from "./hooks/useInboxAccess";
import * as api from "./api";
import { getAllPendings } from "@/features/attendance/api";
const auth = {
  initialized: true,
  isAuthenticated: true,
  user: { id: "u", role: "leader", active: true },
};
vi.mock("react-redux", () => ({
  useSelector: (selector: (s: { auth: typeof auth }) => unknown) =>
    selector({ auth }),
}));
vi.mock("@/store/slices/auth/authSlice", () => ({
  UserRole: { ADMIN: "admin", MEMBER: "member", LEADER: "leader" },
}));
vi.mock("@/features/feature-flags", () => ({
  FeatureFlagKeys: {},
  useIsFeatureEnabled: () => true,
}));
vi.mock("@/features/attendance/api", () => ({
  getAllPendings: vi.fn(async () => ({
    memberPendings: [{}],
    leaderPendings: [{ pendings: [{}] }],
  })),
}));
vi.mock("./api", () => ({
  fetchInboxSummary: vi.fn(async () => ({
    total: 6,
    unreadCount: 4,
    revision: "6",
  })),
  fetchInboxNotifications: vi.fn(async () => ({
    total: 6,
    items: Array.from({ length: 6 }, (_, id) => ({
      id: String(id),
      title: "Aviso " + id,
      preview: "Texto",
      readAt: null,
      createdAt: "2026-12-24",
      source: "EVENTS",
      target: { kind: "EVENTS_PAGE" },
    })),
  })),
  bulkStatus: vi.fn(async () => ({})),
  markInboxNotificationRead: vi.fn(async () => ({})),
  markUnread: vi.fn(),
  bulkDelete: vi.fn(),
  clearRead: vi.fn(),
  removeNotice: vi.fn(),
  markAllInboxNotificationsRead: vi.fn(),
}));
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    <MemoryRouter>{children}</MemoryRouter>
  </QueryClientProvider>
);
afterEach(() => {
  cleanup();
  queryClient.clear();
  vi.clearAllMocks();
  auth.user.active = true;
  auth.user.role = "leader";
});
describe("central", () => {
  it.each(["member", "leader", "admin"])("permite %s ativo", (role) => {
    auth.user.role = role;
    const hook = renderHook(useInboxAccess);
    expect(hook.result.current.enabled).toBe(true);
    auth.user.active = false;
    hook.rerender();
    expect(hook.result.current.enabled).toBe(false);
  });
  it("mantém presenças pessoais e de equipe do líder no cache compartilhado", async () => {
    const { result } = renderHook(useAttendancePendings, { wrapper });
    await waitFor(() => expect(result.current.memberPendingsCount).toBe(1));
    expect(result.current.leaderPendingsCount).toBe(1);
    await invalidateAttendancePendings();
    expect(getAllPendings).toHaveBeenCalledTimes(2);
  });
  it("agrupa perfil e mostra apenas quatro avisos", async () => {
    render(
      <CompleteProfileAlert
        alerts={[
          { id: "missing-photo", message: "Foto" },
          { id: "missing-preferences", message: "Preferências" },
        ]}
      />,
      { wrapper },
    );
    fireEvent.click(screen.getByTestId("notifications-button"));
    expect(
      await screen.findByText("Completar perfil (2 pendências)"),
    ).toBeTruthy();
    await waitFor(() =>
      expect(screen.getAllByTestId("notifications-inbox-item")).toHaveLength(4),
    );
    expect(screen.getByTestId("notifications-view-all")).toBeTruthy();
  });
  it.each([
    ["member", "Minha Equipe|Feed|Minhas ideias|Eventos|Minha conta"],
    [
      "leader",
      "Abrigos & Equipes|Feed|Minhas ideias|Eventos|Lembretes|Minha conta",
    ],
    [
      "admin",
      "Visitantes e cadastros|Operação dos Abrigos|Moderação do Feed|Ideias & Comentários|Eventos|Avaliações|Estúdio Orfanato|Estúdio Clubinho",
    ],
  ])("limita as origens ao perfil %s", async (role, labels) => {
    auth.user.role = role;
    render(<NotificationsCenterPage />, { wrapper });
    const panel = await screen.findByTestId("notifications-sources");
    expect(
      Array.from(
        panel.querySelectorAll("button"),
        (button) => button.textContent,
      ),
    ).toEqual(["Todas as origens", ...labels.split("|")]);
    await screen.findByTestId("notifications-center");
    if (role === "member")
      expect(screen.queryByText("Presença da equipe")).toBeNull();
    if (role === "admin")
      expect(
        screen.queryByTestId("notifications-personal-attendance"),
      ).toBeNull();
  });
  it("aplica filtros do líder e envia os ids da página", async () => {
    render(<NotificationsCenterPage />, { wrapper });
    await screen.findByTestId("notifications-source-reminders");
    expect(
      screen.queryByTestId("notifications-source-communication"),
    ).toBeNull();
    fireEvent.click(screen.getByTestId("notifications-status-unread"));
    fireEvent.change(screen.getByTestId("notifications-search"), {
      target: { value: "agenda" },
    });
    await waitFor(() =>
      expect(api.fetchInboxNotifications).toHaveBeenCalledWith(
        expect.objectContaining({ search: "agenda", status: "unread" }),
        expect.anything(),
      ),
    );
    fireEvent.click(
      (await screen.findByTestId("notifications-select-page")).querySelector(
        "input",
      )!,
    );
    fireEvent.click(screen.getByTestId("notifications-bulk-read"));
    await waitFor(() =>
      expect(api.bulkStatus).toHaveBeenCalledWith(
        { ids: ["0", "1", "2", "3", "4", "5"], read: true },
        expect.anything(),
      ),
    );
  });
});
