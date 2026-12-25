import { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Box,
  Button,
  Chip,
  Collapse,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Skeleton,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import Clear from "@mui/icons-material/Clear";
import Close from "@mui/icons-material/Close";
import FilterList from "@mui/icons-material/FilterList";
import FilterListOff from "@mui/icons-material/FilterListOff";
import Refresh from "@mui/icons-material/Refresh";
import Search from "@mui/icons-material/Search";
import { useSelector } from "react-redux";
import type { RootState } from "@/store/slices";
import { UserRole } from "@/store/slices/auth/authSlice";
import {
  AdminCardGrid,
  AdminDataTable,
  AdminPagination,
} from "@/components/common/admin-shell";
import { getAllPendings } from "../api";
import { useAttendanceResource } from "../hooks/useAttendanceResource";
import {
  ATTENDANCE_CATEGORY_FILTER_OPTIONS,
  ATTENDANCE_HISTORY_PAGE_SIZE,
  ATTENDANCE_PENDINGS_DEFAULT_SORT,
  ATTENDANCE_PENDINGS_PREFIX,
  ATTENDANCE_PENDINGS_SORT_OPTIONS,
  ATTENDANCE_TOUCH_SIZE,
} from "../constants";
import {
  extractPendingShelterOptions,
  flattenAndFilterPendingEntries,
  normalizeAttendanceSearch,
  pendingToSchedule,
  summarizePendingEntries,
} from "../workspace.utils";
import { EventCategory } from "../types";
import type { TeamScheduleDto } from "../types";
import type { AttendancePendingFilters } from "../workspace.types";
import { formatDateBR } from "../utils";
import { attendanceCardSx } from "@/theme/attendance";
import RegisterAttendance from "../components/RegisterAttendance";
import { buildPendingColumns } from "../components/pendingColumns";
import AttendancePendingCard from "../components/AttendancePendingCard";

const FIELD_SX = { "& .MuiOutlinedInput-root": { borderRadius: 2 } } as const;

export default function PendingAttendancePage() {
  const theme = useTheme();
  const isTabletUp = useMediaQuery(theme.breakpoints.up("sm"));
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const isMemberRole = useSelector(
    (state: RootState) => state.auth.user?.role === UserRole.MEMBER,
  );

  const resource = useAttendanceResource(getAllPendings);
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<AttendancePendingFilters>({
    shelterName: "",
    category: "",
    sort: ATTENDANCE_PENDINGS_DEFAULT_SORT,
  });
  const [page, setPage] = useState(1);
  const [personal, setPersonal] = useState<TeamScheduleDto | null>(null);

  const shelterOptions = useMemo(
    () => extractPendingShelterOptions(resource.data?.leaderPendings ?? []),
    [resource.data],
  );

  const entries = useMemo(
    () =>
      flattenAndFilterPendingEntries(
        resource.data?.leaderPendings ?? [],
        search,
        filters,
      ),
    [resource.data, search, filters],
  );

  const summary = useMemo(() => summarizePendingEntries(entries), [entries]);

  const memberPendings = useMemo(
    () =>
      (resource.data?.memberPendings ?? []).filter((pending) => {
        if (
          filters.shelterName &&
          pending.shelterName !== filters.shelterName
        ) {
          return false;
        }
        if (filters.category && pending.category !== filters.category) {
          return false;
        }
        if (!search.trim()) return true;
        return normalizeAttendanceSearch(
          `${pending.shelterName} ${pending.teamName} ${pending.lessonContent}`,
        ).includes(normalizeAttendanceSearch(search));
      }),
    [resource.data, search, filters.shelterName, filters.category],
  );

  const setFilter = useCallback((key: string, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  }, []);

  const activeFilterCount =
    (search.trim() ? 1 : 0) +
    (filters.shelterName ? 1 : 0) +
    (filters.category ? 1 : 0);

  const clearAllFilters = () => {
    setSearch("");
    setFilters((current) => ({
      shelterName: "",
      category: "",
      sort: current.sort,
    }));
    setPage(1);
  };

  const totalPages = Math.max(
    1,
    Math.ceil(entries.length / ATTENDANCE_HISTORY_PAGE_SIZE),
  );
  const currentPage = Math.min(page, totalPages);
  const pagedEntries = useMemo(
    () =>
      entries.slice(
        (currentPage - 1) * ATTENDANCE_HISTORY_PAGE_SIZE,
        currentPage * ATTENDANCE_HISTORY_PAGE_SIZE,
      ),
    [entries, currentPage],
  );

  const columns = useMemo(() => buildPendingColumns(), []);

  return (
    <Box data-testid="pendings-page">
      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", md: "center" }}
        gap={1.5}
        sx={{ mb: 2 }}
      >
        <Box>
          <Typography component="h2" variant="h6" fontWeight={800}>
            Pendências de presença
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Encontros passados que ainda precisam de marcação, dos mais antigos
            aos mais recentes.
          </Typography>
        </Box>
        {!isMemberRole &&
        !resource.loading &&
        !resource.error &&
        entries.length > 0 ? (
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            flexWrap="wrap"
            data-testid="pendings-summary"
          >
            <Chip
              size="small"
              color="warning"
              label={`${summary.totalEvents} encontro(s) pendente(s)`}
              sx={{ fontWeight: 700 }}
            />
            <Chip
              size="small"
              variant="outlined"
              label={`${summary.totalPendingMarks} marcação(ões) sem registro`}
              sx={{ fontWeight: 700 }}
            />
            <Chip
              size="small"
              variant="outlined"
              label={`${summary.totalShelters} abrigo(s)`}
              sx={{ fontWeight: 700 }}
            />
          </Stack>
        ) : null}
      </Stack>

      <Paper
        data-testid={`${ATTENDANCE_PENDINGS_PREFIX}-toolbar`}
        elevation={2}
        sx={{
          p: { xs: 1.5, md: 2.5 },
          mb: { xs: 2, md: 3 },
          borderRadius: 3,
          bgcolor: "background.paper",
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
          }}
        >
          <TextField
            size="small"
            label="Buscar abrigo, equipe ou conteúdo"
            placeholder="Abrigo, equipe, conteúdo ou membro pendente..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            inputProps={{ "data-testid": "pendings-search" }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search sx={{ color: "text.secondary" }} />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <Tooltip title="Limpar busca">
                    <span>
                      <IconButton
                        aria-label="Limpar busca"
                        data-testid={`${ATTENDANCE_PENDINGS_PREFIX}-toolbar-clear`}
                        disabled={!search}
                        onClick={() => {
                          setSearch("");
                          setPage(1);
                        }}
                        size="small"
                      >
                        <Clear fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                </InputAdornment>
              ),
            }}
            sx={{ ...FIELD_SX, flex: "1 1 0", minWidth: 0 }}
          />
          <Tooltip title="Atualizar lista">
            <IconButton
              aria-label="Atualizar lista"
              data-testid={`${ATTENDANCE_PENDINGS_PREFIX}-toolbar-refresh`}
              onClick={resource.reload}
              sx={{
                width: ATTENDANCE_TOUCH_SIZE,
                height: ATTENDANCE_TOUCH_SIZE,
                flexShrink: 0,
              }}
            >
              <Refresh />
            </IconButton>
          </Tooltip>
        </Box>

        {!isMemberRole ? (
          <Box sx={{ mt: 1.5 }}>
            {!isTabletUp ? (
              <Button
                type="button"
                data-testid={`${ATTENDANCE_PENDINGS_PREFIX}-toolbar-toggle-filters`}
                onClick={() => setFiltersOpen((current) => !current)}
                startIcon={
                  <Badge
                    color="primary"
                    badgeContent={activeFilterCount}
                    invisible={activeFilterCount === 0}
                  >
                    <FilterList />
                  </Badge>
                }
                sx={{
                  minHeight: ATTENDANCE_TOUCH_SIZE,
                  textTransform: "none",
                  mb: filtersOpen ? 1.5 : 0,
                }}
                fullWidth
                variant="outlined"
              >
                Filtros
              </Button>
            ) : null}

            <Collapse in={isTabletUp || filtersOpen} unmountOnExit={false}>
              <Box
                sx={{
                  display: "grid",
                  gap: 1.5,
                  alignItems: "center",
                  gridTemplateColumns: {
                    xs: "1fr",
                    sm: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
                  },
                }}
              >
                <TextField
                  select
                  size="small"
                  fullWidth
                  label="Abrigo"
                  value={filters.shelterName}
                  onChange={(event) =>
                    setFilter("shelterName", event.target.value)
                  }
                  InputLabelProps={{ shrink: true }}
                  SelectProps={{ displayEmpty: true }}
                  inputProps={{
                    "data-testid": `${ATTENDANCE_PENDINGS_PREFIX}-filter-shelter`,
                  }}
                  sx={FIELD_SX}
                >
                  <MenuItem value="">Todos os abrigos</MenuItem>
                  {shelterOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  size="small"
                  fullWidth
                  label="Tipo de evento"
                  value={filters.category}
                  onChange={(event) =>
                    setFilter("category", event.target.value)
                  }
                  InputLabelProps={{ shrink: true }}
                  SelectProps={{ displayEmpty: true }}
                  inputProps={{
                    "data-testid": `${ATTENDANCE_PENDINGS_PREFIX}-filter-category`,
                  }}
                  sx={FIELD_SX}
                >
                  <MenuItem value="">Visitas e reuniões</MenuItem>
                  {ATTENDANCE_CATEGORY_FILTER_OPTIONS.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
                {!isDesktop ? (
                  <TextField
                    select
                    size="small"
                    fullWidth
                    label="Ordenar por"
                    value={filters.sort}
                    onChange={(event) => setFilter("sort", event.target.value)}
                    InputLabelProps={{ shrink: true }}
                    inputProps={{
                      "data-testid": `${ATTENDANCE_PENDINGS_PREFIX}-filter-sort`,
                    }}
                    sx={FIELD_SX}
                  >
                    {ATTENDANCE_PENDINGS_SORT_OPTIONS.map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </TextField>
                ) : null}
                <Button
                  type="button"
                  data-testid={`${ATTENDANCE_PENDINGS_PREFIX}-toolbar-clear-filters`}
                  onClick={clearAllFilters}
                  disabled={activeFilterCount === 0}
                  startIcon={<FilterListOff />}
                  sx={{
                    minHeight: ATTENDANCE_TOUCH_SIZE,
                    textTransform: "none",
                    whiteSpace: "nowrap",
                  }}
                >
                  Limpar filtros
                </Button>
              </Box>
            </Collapse>
          </Box>
        ) : null}
      </Paper>

      {resource.loading ? (
        <Skeleton
          data-testid="pendings-loading"
          variant="rounded"
          height={220}
        />
      ) : resource.error ? (
        <Alert
          data-testid="pendings-error"
          severity="error"
          action={
            <Button
              onClick={resource.reload}
              color="inherit"
              sx={{ minHeight: ATTENDANCE_TOUCH_SIZE }}
            >
              Tentar novamente
            </Button>
          }
        >
          {resource.error}
        </Alert>
      ) : (
        <>
          {!entries.length && !memberPendings.length ? (
            <Alert
              data-testid="pendings-empty"
              severity={activeFilterCount > 0 ? "info" : "success"}
            >
              {activeFilterCount > 0
                ? "Nenhuma pendência corresponde aos filtros aplicados."
                : "Tudo em dia! Nenhuma presença pendente."}
            </Alert>
          ) : null}

          {memberPendings.length > 0 ? (
            <Box sx={{ ...attendanceCardSx, mb: 2.5 }}>
              <Typography
                component="h3"
                variant="subtitle1"
                fontWeight={700}
                sx={{ mb: 1 }}
              >
                Minha presença
              </Typography>
              <Stack spacing={1}>
                {memberPendings.map((pending) => (
                  <Button
                    key={`${pending.scheduleId}-${pending.category}`}
                    variant="outlined"
                    onClick={() => setPersonal(pendingToSchedule(pending))}
                    sx={{
                      minHeight: 48,
                      justifyContent: "flex-start",
                      textTransform: "none",
                      fontWeight: 700,
                    }}
                  >
                    {pending.shelterName} ·{" "}
                    {pending.category === EventCategory.VISIT
                      ? "Visita"
                      : "Reunião"}{" "}
                    · {formatDateBR(pending.date)}
                  </Button>
                ))}
              </Stack>
            </Box>
          ) : null}

          {entries.length > 0 ? (
            <>
              {!isDesktop ? (
                <AdminCardGrid testId={`${ATTENDANCE_PENDINGS_PREFIX}-cards`}>
                  {pagedEntries.map((entry) => (
                    <AttendancePendingCard key={entry.id} entry={entry} />
                  ))}
                </AdminCardGrid>
              ) : (
                <AdminDataTable
                  testIdPrefix={ATTENDANCE_PENDINGS_PREFIX}
                  columns={columns}
                  items={pagedEntries}
                  rowKey={(entry) => entry.id}
                  list={{ filters, setFilter }}
                />
              )}

              <AdminPagination
                testIdPrefix={ATTENDANCE_PENDINGS_PREFIX}
                page={currentPage}
                totalPages={totalPages}
                total={entries.length}
                pageSize={ATTENDANCE_HISTORY_PAGE_SIZE}
                onChange={setPage}
              />
            </>
          ) : null}
        </>
      )}

      <Dialog
        data-testid="attendance-personal-dialog"
        open={Boolean(personal)}
        onClose={() => setPersonal(null)}
        fullScreen={!isTabletUp}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          Minha presença
          <IconButton
            aria-label="Fechar registro de presença"
            onClick={() => setPersonal(null)}
            sx={{
              minWidth: ATTENDANCE_TOUCH_SIZE,
              minHeight: ATTENDANCE_TOUCH_SIZE,
            }}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {personal ? (
            <RegisterAttendance
              schedules={[personal]}
              onSuccess={() => {
                setPersonal(null);
                resource.reload();
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </Box>
  );
}
