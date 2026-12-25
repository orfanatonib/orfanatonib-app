import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  Box,
  Paper,
  Container,
  Stack,
  Button,
  Alert,
  LinearProgress,
  Pagination,
  Dialog,
  DialogTitle,
  DialogActions,
} from "@mui/material";
import type { RootState } from "@/store/slices";
import { getHttpStatus } from "@/utils/apiError";
import { fetchInboxNotifications } from "../api";
import { notificationKeys } from "../queryKeys";
import {
  useInboxAccess,
  useInboxSummary,
  useInboxMutations,
  centerQuery,
  ROLE_SOURCES,
  notificationsRetryDelay,
  shouldRetryNotifications,
  type CenterActions,
} from "..";
import { useActivePendings } from "../hooks/useActivePendings";
import { ActivePendingsBanner } from "../components/ActivePendingsBanner";
import { NotificationSources } from "../components/NotificationSources";
import { NotificationsHeader } from "../components/NotificationsHeader";
import { NotificationsFilterBar } from "../components/NotificationsFilterBar";
import { NotificationsBulkBar } from "../components/NotificationsBulkBar";
import { NotificationCenterItem } from "../components/NotificationCenterItem";
import { NotificationsEmptyState } from "../components/NotificationsEmptyState";
export function NotificationsCenterPage() {
  const { userId, enabled } = useInboxAccess();
  const role = useSelector((s: RootState) => s.auth.user?.role);
  const [params, setParams] = useSearchParams();
  const sources = role ? ROLE_SOURCES[role] : [];
  const query = centerQuery(params, sources);
  const top = useRef<HTMLDivElement>(null);
  const summary = useInboxSummary(userId, enabled);
  const pending = useActivePendings();
  const list = useQuery({
    queryKey: [
      ...notificationKeys.lists(userId ?? ""),
      query,
      summary.data?.revision,
    ],
    queryFn: ({ signal }) => fetchInboxNotifications(query, signal),
    enabled,
    retry: (count, error) =>
      shouldRetryNotifications(count, getHttpStatus(error)),
    retryDelay: notificationsRetryDelay,
  });
  const mutations = useInboxMutations(userId);
  const busy = Object.values(mutations).some((m) => m.isPending);
  const [selection, select] = useState<string[]>([]);
  const [deletion, confirm] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);
  const items = list.data?.items ?? [];
  const ids = items.map((item) => item.id);
  const selected = selection.filter((id) => ids.includes(id));
  const pages = Math.ceil((list.data?.total ?? 0) / query.limit);
  const change = useCallback(
    (key: string, value: string) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (key !== "page") next.delete("page");
          if (value) next.set(key, value);
          else next.delete(key);
          return next;
        },
        { replace: key === "q" },
      );
    },
    [setParams],
  );
  useEffect(() => {
    select([]);
    confirm(null);
  }, [params, userId]);
  useEffect(() => {
    if (list.data && query.page > Math.max(1, pages))
      change("page", String(Math.max(1, pages)));
  }, [list.data, pages, query.page, change]);
  const options = {
    onSuccess: () => {
      select([]);
      setFailed(false);
    },
    onError: () => setFailed(true),
  };
  const actions: CenterActions = {
    busy,
    status: (ids, read) => mutations.bulkStatus.mutate({ ids, read }, options),
    remove: confirm,
    toggle: (item) =>
      (item.readAt ? mutations.markUnread : mutations.markRead).mutate(
        item.id,
        options,
      ),
  };
  function remove() {
    if (!deletion) return;
    if (!deletion.length) mutations.clearRead.mutate(undefined, options);
    else if (deletion.length === 1)
      mutations.remove.mutate(deletion[0], options);
    else mutations.bulkDelete.mutate(deletion, options);
    confirm(null);
  }
  if (!enabled || !role)
    return (
      <Alert data-testid="notifications-disabled" severity="info">
        Central indisponível.
      </Alert>
    );
  return (
    <Box sx={{ bgcolor: "#f4f6f5", minHeight: "100vh", color: "#18201c" }}>
      <Container
        disableGutters
        maxWidth={false}
        data-testid="notifications-center"
        sx={{
          width: { xs: "98%", md: "90%" },
          py: { xs: 2, md: 4 },
          "& .MuiPaper-root": {
            borderRadius: "16px",
            borderColor: "#dfe5e2",
            boxShadow: "0 2px 5px #203a2c05",
          },
          "& .MuiButton-root": {
            textTransform: "none",
            borderRadius: "10px",
            fontSize: 14,
          },
          "& .MuiIconButton-root": {
            height: 44,
            width: 44,
            color: "#606d68",
            "& svg": { fontSize: 20 },
          },
          "& .MuiCheckbox-root": {
            color: "#89958f",
            "&.Mui-checked, &.MuiCheckbox-indeterminate": { color: "#242d29" },
            "& svg": { fontSize: 20 },
          },

          "& .MuiButton-root, & .MuiCheckbox-root, & .MuiPaginationItem-root": {
            minHeight: 44,
            minWidth: 44,
          },
        }}
      >
        <Stack spacing={3}>
          <NotificationsHeader
            summary={summary.data}
            busy={busy}
            read={() => mutations.markAllRead.mutate(undefined, options)}
            clear={() => confirm([])}
          />
          <Box
            sx={{
              display: "grid",
              alignItems: "start",
              gridTemplateColumns: {
                xs: "minmax(0,1fr)",
                md: "260px minmax(0,1fr)",
              },
              gap: { xs: 1.5, md: 3 },
            }}
          >
            <Stack spacing={2} sx={{ minWidth: 0 }}>
              <NotificationSources
                role={role}
                query={query}
                sources={sources}
                change={change}
              />
              <ActivePendingsBanner {...pending} />
            </Stack>
            <Paper
              variant="outlined"
              ref={top}
              sx={{ overflow: "hidden", scrollMarginTop: 85, minWidth: 0 }}
            >
              <NotificationsFilterBar query={query} change={change} />
              {failed && (
                <Alert
                  data-testid="notifications-action-error"
                  severity="error"
                  onClose={() => setFailed(false)}
                >
                  Não foi possível concluir a ação. Tente novamente.
                </Alert>
              )}
              {(list.isError || summary.isError) && (
                <Alert
                  data-testid="notifications-center-error"
                  severity="error"
                  action={
                    <Button
                      onClick={() => {
                        void list.refetch();
                        void summary.refetch();
                      }}
                    >
                      Tentar novamente
                    </Button>
                  }
                >
                  Falha ao carregar notificações.
                </Alert>
              )}
              {list.isPending ? (
                <LinearProgress data-testid="notifications-center-loading" />
              ) : !items.length && !list.isError ? (
                <NotificationsEmptyState />
              ) : null}
              {!!items.length && (
                <NotificationsBulkBar
                  total={list.data?.total ?? 0}
                  page={query.page}
                  limit={query.limit}
                  ids={ids}
                  selected={selected}
                  select={select}
                  actions={actions}
                />
              )}
              {items.map((item) => (
                <NotificationCenterItem
                  role={role}
                  item={item}
                  key={item.id}
                  checked={selected.includes(item.id)}
                  select={() =>
                    select(
                      selected.includes(item.id)
                        ? selected.filter((id) => id !== item.id)
                        : [...selected, item.id],
                    )
                  }
                  actions={actions}
                />
              ))}
              {pages > 1 && (
                <Pagination
                  data-testid="notifications-pagination"
                  sx={{
                    display: "flex",
                    justifyContent: "center",
                    py: 2,
                    borderTop: "1px solid #e6ebe8",
                  }}
                  count={pages}
                  page={query.page}
                  siblingCount={0}
                  onChange={(_, page) => {
                    change("page", String(page));
                    top.current?.scrollIntoView({ behavior: "smooth" });
                  }}
                />
              )}
            </Paper>
          </Box>
        </Stack>
        <Dialog
          data-testid="notifications-confirm"
          open={!!deletion}
          onClose={() => confirm(null)}
        >
          <DialogTitle>
            {deletion?.length
              ? "Excluir as notificações selecionadas?"
              : "Excluir todas as notificações lidas?"}
          </DialogTitle>
          <DialogActions>
            <Button onClick={() => confirm(null)}>Cancelar</Button>
            <Button
              color="error"
              data-testid="notifications-confirm-delete"
              onClick={remove}
            >
              Excluir
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
}
