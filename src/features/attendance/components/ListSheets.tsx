import { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Box,
  Button,
  Chip,
  Collapse,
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
import FilterList from "@mui/icons-material/FilterList";
import FilterListOff from "@mui/icons-material/FilterListOff";
import Refresh from "@mui/icons-material/Refresh";
import Search from "@mui/icons-material/Search";
import AdminCardGrid from "@/components/common/admin-shell/AdminCardGrid";
import AdminDataTable from "@/components/common/admin-shell/AdminDataTable";
import AdminPagination from "@/components/common/admin-shell/AdminPagination";
import DayPickerField from "@/components/common/DayPickerField";
import { getHierarchicalSheets } from "../api";
import { useAttendanceResource } from "../hooks/useAttendanceResource";
import {
  ATTENDANCE_CATEGORY_FILTER_OPTIONS,
  ATTENDANCE_HISTORY_DEFAULT_SORT,
  ATTENDANCE_HISTORY_PAGE_SIZE,
  ATTENDANCE_HISTORY_PREFIX,
  ATTENDANCE_HISTORY_SORT_OPTIONS,
  ATTENDANCE_STATUS_FILTER_OPTIONS,
  ATTENDANCE_TOUCH_SIZE,
  AttendanceSheetStatusFilter,
} from "../constants";
import {
  attendancePeriodValid,
  extractHistoryShelterOptions,
  flattenAndFilterHistoryEntries,
  summarizeHistoryEntries,
} from "../workspace.utils";
import type { PeriodQuery } from "../types";
import type {
  AttendanceHistoryEntry,
  AttendanceHistoryFilters,
} from "../workspace.types";
import { attendancePrimarySx } from "@/theme/attendance";
import { buildHistoryColumns } from "./historyColumns";
import AttendanceHistoryCard from "./AttendanceHistoryCard";
import AttendanceHistoryDetailDialog from "./AttendanceHistoryDetailDialog";

const FIELD_SX = { "& .MuiOutlinedInput-root": { borderRadius: 2 } } as const;

export default function ListSheets() {
  const theme = useTheme();
  const isTabletUp = useMediaQuery(theme.breakpoints.up("sm"));
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));

  const [period, setPeriod] = useState<PeriodQuery>({});
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<AttendanceHistoryFilters>({
    shelterId: "",
    category: "",
    status: AttendanceSheetStatusFilter.ALL,
    sort: ATTENDANCE_HISTORY_DEFAULT_SORT,
  });
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<AttendanceHistoryEntry | null>(null);

  const load = useCallback(() => getHierarchicalSheets(period), [period]);
  const resource = useAttendanceResource(load);
  const valid = attendancePeriodValid(start, end);

  const shelterOptions = useMemo(
    () => extractHistoryShelterOptions(resource.data ?? []),
    [resource.data],
  );

  const entries = useMemo(
    () => flattenAndFilterHistoryEntries(resource.data ?? [], search, filters),
    [resource.data, search, filters],
  );

  const summary = useMemo(() => summarizeHistoryEntries(entries), [entries]);

  const setFilter = useCallback((key: string, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  }, []);

  const hasDateFilter = Boolean(
    start || end || period.startDate || period.endDate,
  );

  const activeFilterCount =
    (search.trim() ? 1 : 0) +
    (hasDateFilter ? 1 : 0) +
    (filters.shelterId ? 1 : 0) +
    (filters.category ? 1 : 0) +
    (filters.status ? 1 : 0);

  const clearClientFilters = () => {
    setSearch("");
    setStart("");
    setEnd("");
    setPeriod((current) =>
      current.startDate || current.endDate ? {} : current,
    );
    setFilters((current) => ({
      shelterId: "",
      category: "",
      status: AttendanceSheetStatusFilter.ALL,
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

  const columns = useMemo(
    () => buildHistoryColumns({ onView: setViewing }),
    [],
  );

  return (
    <Box data-testid="attendance-history-page">
      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", md: "center" }}
        gap={1.5}
        sx={{ mb: 2 }}
      >
        <Box>
          <Typography component="h2" variant="h6" fontWeight={800}>
            Histórico de presenças
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Consulte o histórico de encontros, filtre por período, abrigo ou
            situação e veja a chamada completa.
          </Typography>
        </Box>
        {!resource.loading && !resource.error ? (
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            flexWrap="wrap"
            data-testid="attendance-history-summary"
          >
            <Chip
              size="small"
              label={`${summary.total} encontro(s)`}
              color="primary"
              variant="outlined"
              sx={{ fontWeight: 700 }}
            />
            <Chip
              size="small"
              label={`${summary.present} presenças`}
              color="success"
              variant="outlined"
              sx={{ fontWeight: 700 }}
            />
            <Chip
              size="small"
              label={`${summary.absent} faltas`}
              color={summary.absent > 0 ? "error" : "default"}
              variant="outlined"
              sx={{ fontWeight: 700 }}
            />
            {summary.pending > 0 ? (
              <Chip
                size="small"
                label={`${summary.pending} pendentes`}
                color="warning"
                sx={{ fontWeight: 700 }}
              />
            ) : null}
          </Stack>
        ) : null}
      </Stack>

      <Paper
        component="form"
        data-testid={`${ATTENDANCE_HISTORY_PREFIX}-toolbar`}
        elevation={2}
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) {
            setPeriod({
              startDate: start || undefined,
              endDate: end || undefined,
            });
            setPage(1);
          }
        }}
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
            placeholder="Abrigo, equipe, conteúdo da lição ou membro..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            inputProps={{
              "data-testid": `${ATTENDANCE_HISTORY_PREFIX}-toolbar-search`,
            }}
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
                        data-testid={`${ATTENDANCE_HISTORY_PREFIX}-toolbar-clear`}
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
              data-testid={`${ATTENDANCE_HISTORY_PREFIX}-toolbar-refresh`}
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

        <Box
          sx={{
            mt: 1.5,
            display: "grid",
            gap: 1.5,
            alignItems: "start",
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              sm: "minmax(0, 1fr) minmax(0, 1fr) auto",
            },
          }}
        >
          <DayPickerField
            size="small"
            label="De"
            value={start}
            onChange={setStart}
            maxDate={end || undefined}
            error={!valid}
            testId={`${ATTENDANCE_HISTORY_PREFIX}-filter-start`}
          />
          <DayPickerField
            size="small"
            label="Até"
            value={end}
            onChange={setEnd}
            minDate={start || undefined}
            error={!valid}
            helperText={
              !valid
                ? "A data final deve ser igual ou posterior à inicial."
                : undefined
            }
            testId={`${ATTENDANCE_HISTORY_PREFIX}-filter-end`}
          />
          <Button
            type="submit"
            disabled={!valid || resource.loading}
            variant="contained"
            data-testid={`${ATTENDANCE_HISTORY_PREFIX}-apply-period`}
            sx={{
              ...attendancePrimarySx,
              minHeight: { xs: ATTENDANCE_TOUCH_SIZE, md: 40 },
              px: 2.5,
              whiteSpace: "nowrap",
              gridColumn: { xs: "1 / -1", sm: "auto" },
            }}
          >
            Aplicar
          </Button>
        </Box>

        <Box sx={{ mt: 1.5 }}>
          {!isTabletUp ? (
            <Button
              type="button"
              data-testid={`${ATTENDANCE_HISTORY_PREFIX}-toolbar-toggle-filters`}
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
                  sm: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
                },
              }}
            >
              <TextField
                select
                size="small"
                fullWidth
                label="Abrigo"
                value={filters.shelterId}
                onChange={(event) => setFilter("shelterId", event.target.value)}
                InputLabelProps={{ shrink: true }}
                SelectProps={{ displayEmpty: true }}
                inputProps={{
                  "data-testid": `${ATTENDANCE_HISTORY_PREFIX}-filter-shelter`,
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
                onChange={(event) => setFilter("category", event.target.value)}
                InputLabelProps={{ shrink: true }}
                SelectProps={{ displayEmpty: true }}
                inputProps={{
                  "data-testid": `${ATTENDANCE_HISTORY_PREFIX}-filter-category`,
                }}
                sx={FIELD_SX}
              >
                <MenuItem value="">Todos</MenuItem>
                {ATTENDANCE_CATEGORY_FILTER_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                size="small"
                fullWidth
                label="Situação"
                value={filters.status}
                onChange={(event) => setFilter("status", event.target.value)}
                InputLabelProps={{ shrink: true }}
                SelectProps={{ displayEmpty: true }}
                inputProps={{
                  "data-testid": `${ATTENDANCE_HISTORY_PREFIX}-filter-status`,
                }}
                sx={FIELD_SX}
              >
                <MenuItem value={AttendanceSheetStatusFilter.ALL}>
                  Todas
                </MenuItem>
                {ATTENDANCE_STATUS_FILTER_OPTIONS.map((option) => (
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
                    "data-testid": `${ATTENDANCE_HISTORY_PREFIX}-filter-sort`,
                  }}
                  sx={FIELD_SX}
                >
                  {ATTENDANCE_HISTORY_SORT_OPTIONS.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
              ) : null}
              <Button
                type="button"
                data-testid={`${ATTENDANCE_HISTORY_PREFIX}-toolbar-clear-filters`}
                onClick={clearClientFilters}
                disabled={activeFilterCount === 0}
                startIcon={<FilterListOff />}
                sx={{
                  minHeight: { xs: ATTENDANCE_TOUCH_SIZE, md: 40 },
                  textTransform: "none",
                  whiteSpace: "nowrap",
                }}
              >
                Limpar filtros
              </Button>
            </Box>
          </Collapse>
        </Box>
      </Paper>

      {resource.loading ? (
        <Skeleton
          data-testid="attendance-history-loading"
          variant="rounded"
          height={240}
        />
      ) : resource.error ? (
        <Alert
          data-testid="attendance-history-error"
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
      ) : entries.length === 0 ? (
        <Alert data-testid="attendance-history-empty" severity="info">
          Nenhum encontro encontrado. Ajuste o período ou os filtros.
        </Alert>
      ) : (
        <>
          {!isDesktop ? (
            <AdminCardGrid testId={`${ATTENDANCE_HISTORY_PREFIX}-cards`}>
              {pagedEntries.map((entry) => (
                <AttendanceHistoryCard
                  key={entry.id}
                  entry={entry}
                  onView={setViewing}
                />
              ))}
            </AdminCardGrid>
          ) : (
            <AdminDataTable
              testIdPrefix={ATTENDANCE_HISTORY_PREFIX}
              columns={columns}
              items={pagedEntries}
              rowKey={(entry) => entry.id}
              list={{ filters, setFilter }}
            />
          )}

          <AdminPagination
            testIdPrefix={ATTENDANCE_HISTORY_PREFIX}
            page={currentPage}
            totalPages={totalPages}
            total={entries.length}
            pageSize={ATTENDANCE_HISTORY_PAGE_SIZE}
            onChange={setPage}
          />
        </>
      )}

      <AttendanceHistoryDetailDialog
        entry={viewing}
        onClose={() => setViewing(null)}
      />
    </Box>
  );
}
