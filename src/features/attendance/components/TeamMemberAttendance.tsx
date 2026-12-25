import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Pagination,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import ArrowBack from "@mui/icons-material/ArrowBack";
import CalendarTodayOutlined from "@mui/icons-material/CalendarTodayOutlined";
import CheckCircleOutline from "@mui/icons-material/CheckCircleOutline";
import Clear from "@mui/icons-material/Clear";
import DoneAllOutlined from "@mui/icons-material/DoneAllOutlined";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import HomeOutlined from "@mui/icons-material/HomeOutlined";
import InfoOutlined from "@mui/icons-material/InfoOutlined";
import MenuBookOutlined from "@mui/icons-material/MenuBookOutlined";
import PersonOffOutlined from "@mui/icons-material/PersonOffOutlined";
import RoomOutlined from "@mui/icons-material/RoomOutlined";
import SaveOutlined from "@mui/icons-material/SaveOutlined";
import Search from "@mui/icons-material/Search";
import TaskAltOutlined from "@mui/icons-material/TaskAltOutlined";
import {
  attendanceCardSx,
  attendanceColors,
  attendancePrimarySx,
} from "@/theme/attendance";
import UnsavedChangesDialog from "@/components/common/modal/UnsavedChangesDialog";
import { useTeamAttendance } from "../hooks/useTeamAttendance";
import { AttendanceType, EventCategory } from "../types";
import type { TeamAttendanceProps } from "../workspace.types";
import {
  ATTENDANCE_MEMBERS_PAGE_SIZE,
  ATTENDANCE_TOUCH_SIZE,
} from "../constants";
import {
  calculateAttendanceProgress,
  normalizeAttendanceSearch,
  resolveScheduleVenue,
} from "../workspace.utils";
import { formatDateBR, formatScheduleLabel } from "../utils";
import AttendanceCategoryBadge from "./AttendanceCategoryBadge";
import AttendanceMemberRow from "./AttendanceMemberRow";

export default function TeamMemberAttendance({
  shelter,
  team,
  schedules,
  onBack,
  onAttendanceRegistered,
  onBusyChange,
}: TeamAttendanceProps) {
  const form = useTeamAttendance({ team, schedules, onAttendanceRegistered });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const disabled = !form.ready || form.formState.loading;
  const hasLinkedMembers = form.membersOnly.length > 0;

  const selectedSchedule = useMemo(
    () =>
      form.filteredSchedules.find(
        (schedule) => schedule.id === form.scheduleId,
      ) ?? null,
    [form.filteredSchedules, form.scheduleId],
  );

  const selectedScheduleDate = selectedSchedule
    ? formatDateBR(
        selectedSchedule.date ||
          selectedSchedule.visitDate ||
          selectedSchedule.meetingDate,
      )
    : "";

  const selectedScheduleVenue = selectedSchedule
    ? resolveScheduleVenue(selectedSchedule)
    : "";

  const progress = useMemo(
    () => calculateAttendanceProgress(form.counts),
    [form.counts],
  );

  const members = Object.values(form.memberAttendances).filter((row) =>
    normalizeAttendanceSearch(row.member.name).includes(
      normalizeAttendanceSearch(search),
    ),
  );

  const pageCount = Math.max(
    1,
    Math.ceil(members.length / ATTENDANCE_MEMBERS_PAGE_SIZE),
  );
  const currentPage = Math.min(page, pageCount);
  const visible = members.slice(
    (currentPage - 1) * ATTENDANCE_MEMBERS_PAGE_SIZE,
    currentPage * ATTENDANCE_MEMBERS_PAGE_SIZE,
  );

  useEffect(() => {
    onBusyChange?.(form.formState.loading);
    return () => onBusyChange?.(false);
  }, [form.formState.loading, onBusyChange]);

  const changeSelection = (action: () => void) => {
    if (form.formState.loading) return;
    if (form.isDirty) setPendingAction(() => action);
    else action();
  };

  return (
    <Box data-testid="team-attendance-page" sx={{ minWidth: 0 }}>
      <Box
        data-testid="team-attendance-header"
        sx={{
          ...attendanceCardSx,
          p: 0,
          mb: 2.5,
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            p: { xs: 2, md: 2.5 },
            background: `linear-gradient(180deg, ${attendanceColors.soft} 0%, ${attendanceColors.surface} 100%)`,
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "stretch", sm: "center" }}
            gap={1.5}
          >
            <Stack
              direction="row"
              spacing={1.5}
              alignItems="center"
              sx={{ minWidth: 0 }}
            >
              <Avatar
                aria-hidden="true"
                variant="rounded"
                sx={{
                  width: { xs: 44, sm: 48 },
                  height: { xs: 44, sm: 48 },
                  borderRadius: 2.5,
                  bgcolor: attendanceColors.accent,
                  color: attendanceColors.surface,
                  flexShrink: 0,
                }}
              >
                <GroupsOutlined />
              </Avatar>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography
                  variant="caption"
                  sx={{
                    display: "block",
                    fontWeight: 700,
                    color: attendanceColors.accent,
                    overflowWrap: "anywhere",
                    lineHeight: 1.3,
                  }}
                >
                  {shelter.shelterName}
                </Typography>
                <Stack
                  direction="row"
                  spacing={1}
                  useFlexGap
                  flexWrap="wrap"
                  alignItems="center"
                  sx={{ mt: 0.25 }}
                >
                  <Typography
                    component="h2"
                    variant="h6"
                    fontWeight={800}
                    sx={{
                      color: attendanceColors.ink,
                      fontSize: { xs: "1.15rem", sm: "1.3rem" },
                      lineHeight: 1.25,
                    }}
                  >
                    Equipe {team.teamNumber}
                  </Typography>
                  <Chip
                    size="small"
                    label={`${form.membersOnly.length} ${
                      form.membersOnly.length === 1
                        ? "integrante"
                        : "integrantes"
                    }`}
                    sx={{
                      fontWeight: 700,
                      bgcolor: attendanceColors.surface,
                      color: attendanceColors.muted,
                      border: "1px solid",
                      borderColor: attendanceColors.border,
                    }}
                  />
                </Stack>
                {team.description ? (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 0.25, overflowWrap: "anywhere" }}
                  >
                    {team.description}
                  </Typography>
                ) : null}
              </Box>
            </Stack>

            <Button
              type="button"
              variant="outlined"
              data-testid="team-attendance-back"
              startIcon={<ArrowBack fontSize="small" aria-hidden="true" />}
              onClick={() => changeSelection(onBack)}
              disabled={form.formState.loading}
              sx={{
                minHeight: ATTENDANCE_TOUCH_SIZE,
                px: 2,
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 700,
                whiteSpace: "nowrap",
                flexShrink: 0,
                bgcolor: attendanceColors.surface,
                borderColor: attendanceColors.border,
                color: attendanceColors.ink,
                "&:hover": {
                  bgcolor: attendanceColors.subtleSurface,
                  borderColor: attendanceColors.accent,
                },
              }}
            >
              Trocar equipe
            </Button>
          </Stack>
        </Box>

        <Divider sx={{ borderColor: attendanceColors.border }} />

        <Box
          data-testid="team-attendance-event-section"
          sx={{ p: { xs: 2, md: 2.5 } }}
        >
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "260px minmax(0, 1fr)",
              },
              gap: 1.75,
              alignItems: "center",
            }}
          >
            <ToggleButtonGroup
              value={form.eventTypeFilter}
              exclusive
              disabled={form.formState.loading}
              aria-label="Tipo de evento"
              onChange={(_, value: EventCategory | null) =>
                value &&
                changeSelection(() => {
                  form.setEventTypeFilter(value);
                  setPage(1);
                })
              }
              sx={{
                bgcolor: attendanceColors.segmentedTrack,
                p: 0.5,
                borderRadius: 2.5,
                border: "1px solid",
                borderColor: attendanceColors.border,
                "& .MuiToggleButtonGroup-grouped": {
                  border: "none !important",
                  borderRadius: "8px !important",
                  m: 0,
                },
                "& .MuiToggleButton-root": {
                  flex: 1,
                  minHeight: ATTENDANCE_TOUCH_SIZE,
                  minWidth: 0,
                  gap: 0.75,
                  textTransform: "none",
                  fontWeight: 700,
                  color: attendanceColors.muted,
                  transition: "all 0.15s ease",
                },
                "& .MuiToggleButton-root.Mui-selected": {
                  bgcolor: attendanceColors.surface,
                  color: attendanceColors.accent,
                  boxShadow: "0 1px 4px rgba(15, 23, 42, 0.10)",
                  "&:hover": {
                    bgcolor: attendanceColors.surface,
                  },
                },
              }}
            >
              <ToggleButton value={EventCategory.VISIT}>
                <HomeOutlined fontSize="small" aria-hidden="true" />
                Visitas
              </ToggleButton>
              <ToggleButton value={EventCategory.MEETING}>
                <GroupsOutlined fontSize="small" aria-hidden="true" />
                Reuniões
              </ToggleButton>
            </ToggleButtonGroup>

            <TextField
              select
              fullWidth
              size="small"
              label="Evento"
              value={form.scheduleId}
              disabled={
                form.formState.loading || !form.filteredSchedules.length
              }
              onChange={(event) =>
                changeSelection(() => {
                  form.setScheduleId(event.target.value);
                  setPage(1);
                })
              }
              sx={{
                minWidth: 0,
                "& .MuiOutlinedInput-root": {
                  minHeight: 48,
                  borderRadius: 2.5,
                  bgcolor: attendanceColors.surface,
                },
                "& .MuiSelect-select.MuiInputBase-input": {
                  display: "block",
                  boxSizing: "border-box",
                  py: 1.25,
                  paddingRight: "40px",
                  whiteSpace: "normal",
                  overflowWrap: "anywhere",
                  height: "auto",
                  fontWeight: 600,
                },
              }}
            >
              {form.filteredSchedules.map((schedule) => (
                <MenuItem
                  key={`${schedule.id}-${schedule.category}`}
                  value={schedule.id}
                  sx={{ whiteSpace: "normal", py: 1.25 }}
                >
                  <Box
                    component="span"
                    sx={{
                      display: "block",
                      whiteSpace: "normal",
                      overflowWrap: "anywhere",
                      minWidth: 0,
                    }}
                  >
                    {formatScheduleLabel(schedule)}
                  </Box>
                </MenuItem>
              ))}
            </TextField>
          </Box>

          {selectedSchedule ? (
            <Box
              data-testid="team-attendance-selected-event"
              sx={{
                mt: 1.75,
                p: { xs: 1.5, sm: 1.75 },
                borderRadius: 2.5,
                bgcolor: attendanceColors.subtleSurface,
                border: "1px solid",
                borderColor: attendanceColors.border,
              }}
            >
              <Stack
                direction="row"
                spacing={1}
                useFlexGap
                flexWrap="wrap"
                alignItems="center"
              >
                <AttendanceCategoryBadge category={selectedSchedule.category} />
                <Chip
                  size="small"
                  label={`Encontro #${selectedSchedule.visitNumber}`}
                  sx={{
                    fontWeight: 700,
                    bgcolor: attendanceColors.surface,
                    color: attendanceColors.ink,
                    border: "1px solid",
                    borderColor: attendanceColors.border,
                  }}
                />
                {selectedScheduleDate ? (
                  <Stack
                    direction="row"
                    spacing={0.5}
                    alignItems="center"
                    sx={{ color: attendanceColors.muted }}
                  >
                    <CalendarTodayOutlined
                      sx={{ fontSize: 15 }}
                      aria-hidden="true"
                    />
                    <Typography
                      variant="body2"
                      fontWeight={700}
                      sx={{ color: attendanceColors.ink }}
                    >
                      {selectedScheduleDate}
                    </Typography>
                  </Stack>
                ) : null}
              </Stack>

              {selectedSchedule.lessonContent || selectedScheduleVenue ? (
                <Stack
                  direction={{ xs: "column", md: "row" }}
                  spacing={{ xs: 0.75, md: 2.5 }}
                  sx={{ mt: 1.25 }}
                >
                  {selectedSchedule.lessonContent ? (
                    <Stack
                      direction="row"
                      spacing={0.75}
                      alignItems="flex-start"
                      sx={{ minWidth: 0, flex: 1 }}
                    >
                      <MenuBookOutlined
                        sx={{
                          fontSize: 17,
                          mt: "2px",
                          color: attendanceColors.accent,
                          flexShrink: 0,
                        }}
                        aria-hidden="true"
                      />
                      <Typography
                        variant="body2"
                        sx={{
                          color: attendanceColors.ink,
                          overflowWrap: "anywhere",
                        }}
                      >
                        <Box
                          component="span"
                          sx={{
                            fontWeight: 700,
                            color: attendanceColors.muted,
                          }}
                        >
                          Conteúdo:{" "}
                        </Box>
                        {selectedSchedule.lessonContent}
                      </Typography>
                    </Stack>
                  ) : null}

                  {selectedScheduleVenue ? (
                    <Stack
                      direction="row"
                      spacing={0.75}
                      alignItems="flex-start"
                      sx={{ minWidth: 0 }}
                    >
                      <RoomOutlined
                        sx={{
                          fontSize: 17,
                          mt: "2px",
                          color: attendanceColors.muted,
                          flexShrink: 0,
                        }}
                        aria-hidden="true"
                      />
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ overflowWrap: "anywhere" }}
                      >
                        {selectedScheduleVenue}
                      </Typography>
                    </Stack>
                  ) : null}
                </Stack>
              ) : null}
            </Box>
          ) : null}

          {form.selectionError ? (
            <Alert
              data-testid="team-attendance-selection-error"
              severity="warning"
              sx={{ mt: 1.75, borderRadius: 2 }}
              action={
                <Button
                  type="button"
                  onClick={() => form.setScheduleId("")}
                  color="inherit"
                  sx={{
                    minHeight: ATTENDANCE_TOUCH_SIZE,
                    textTransform: "none",
                    fontWeight: 700,
                  }}
                >
                  Escolher evento
                </Button>
              }
            >
              O evento deste link não está disponível para esta equipe e
              categoria.
            </Alert>
          ) : null}

          {!form.filteredSchedules.length ? (
            <Alert
              data-testid="team-attendance-no-events"
              severity="info"
              sx={{ mt: 1.75, borderRadius: 2 }}
            >
              Nenhuma{" "}
              {form.eventTypeFilter === EventCategory.VISIT
                ? "visita"
                : "reunião"}{" "}
              agendada para esta equipe. Selecione outro tipo de evento ou
              confira a agenda.
            </Alert>
          ) : null}
        </Box>
      </Box>

      {form.loadError ? (
        <Alert
          data-testid="team-attendance-load-error"
          severity="error"
          sx={{ borderRadius: 2.5 }}
          action={
            <Button
              type="button"
              onClick={form.retryLoad}
              color="inherit"
              sx={{
                minHeight: ATTENDANCE_TOUCH_SIZE,
                textTransform: "none",
                fontWeight: 700,
              }}
            >
              Tentar novamente
            </Button>
          }
        >
          {form.loadError}
        </Alert>
      ) : form.scheduleId && !form.ready ? (
        <Box
          data-testid="team-attendance-loading"
          sx={{ ...attendanceCardSx, py: 3.5 }}
        >
          <LinearProgress sx={{ borderRadius: 1 }} />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
            Carregando a frequência antes de liberar o preenchimento...
          </Typography>
        </Box>
      ) : form.ready && !hasLinkedMembers ? (
        <Box
          data-testid="team-attendance-no-members"
          sx={{
            ...attendanceCardSx,
            py: { xs: 4, sm: 5 },
            px: { xs: 2.5, sm: 4 },
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 1.25,
          }}
        >
          <Avatar
            aria-hidden="true"
            sx={{
              width: 56,
              height: 56,
              bgcolor: attendanceColors.soft,
              color: attendanceColors.accent,
              mb: 0.5,
            }}
          >
            <PersonOffOutlined />
          </Avatar>
          <Typography
            component="h3"
            variant="subtitle1"
            fontWeight={800}
            sx={{ color: attendanceColors.ink }}
          >
            Esta equipe ainda não tem membros vinculados.
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ maxWidth: 460 }}
          >
            Vincule integrantes a esta equipe no gerenciamento de membros ou
            escolha outra equipe para lançar a frequência.
          </Typography>
          <Button
            type="button"
            variant="outlined"
            startIcon={<ArrowBack fontSize="small" aria-hidden="true" />}
            onClick={() => changeSelection(onBack)}
            sx={{
              mt: 1,
              minHeight: ATTENDANCE_TOUCH_SIZE,
              px: 2.5,
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 700,
              color: attendanceColors.accent,
              borderColor: attendanceColors.softBorder,
              bgcolor: attendanceColors.soft,
              "&:hover": {
                bgcolor: attendanceColors.soft,
                borderColor: attendanceColors.accent,
              },
            }}
          >
            Escolher outra equipe
          </Button>
        </Box>
      ) : form.ready ? (
        <>
          <Box
            data-testid="team-attendance-toolbar"
            sx={{ ...attendanceCardSx, mb: 2 }}
          >
            <Stack
              direction={{ xs: "column", md: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", md: "center" }}
              gap={1.5}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  component="h3"
                  variant="subtitle1"
                  fontWeight={800}
                  sx={{ color: attendanceColors.ink }}
                >
                  Marque a presença de cada membro
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  As marcações só são enviadas quando você toca em salvar.
                </Typography>
              </Box>

              <Stack
                direction="row"
                gap={1}
                useFlexGap
                flexWrap="wrap"
                alignItems="center"
              >
                <Chip
                  data-testid="team-attendance-present-count"
                  label={`${form.counts.present} ${
                    form.counts.present === 1 ? "presente" : "presentes"
                  }`}
                  sx={{
                    fontWeight: 700,
                    bgcolor: attendanceColors.presentBg,
                    color: attendanceColors.presentInk,
                    border: "1px solid",
                    borderColor: attendanceColors.presentBorder,
                  }}
                />
                <Chip
                  data-testid="team-attendance-absent-count"
                  label={`${form.counts.absent} ${
                    form.counts.absent === 1 ? "falta" : "faltas"
                  }`}
                  sx={{
                    fontWeight: 700,
                    bgcolor: attendanceColors.absentBg,
                    color: attendanceColors.absentInk,
                    border: "1px solid",
                    borderColor: attendanceColors.absentBorder,
                  }}
                />
                <Chip
                  data-testid="team-attendance-pending-count"
                  label={`${form.counts.pending} por marcar`}
                  sx={{
                    fontWeight: 700,
                    bgcolor:
                      form.counts.pending > 0
                        ? attendanceColors.pendingBg
                        : attendanceColors.neutralBg,
                    color:
                      form.counts.pending > 0
                        ? attendanceColors.pendingInk
                        : attendanceColors.neutralInk,
                    border: "1px solid",
                    borderColor:
                      form.counts.pending > 0
                        ? attendanceColors.pendingBorder
                        : attendanceColors.neutralBorder,
                  }}
                />
              </Stack>
            </Stack>

            <Box data-testid="team-attendance-progress" sx={{ mt: 1.75 }}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mb: 0.5 }}
              >
                <Typography
                  variant="caption"
                  fontWeight={700}
                  color="text.secondary"
                >
                  Progresso da chamada ({progress.completed} de{" "}
                  {form.counts.total})
                </Typography>
                <Typography
                  variant="caption"
                  fontWeight={800}
                  sx={{ color: attendanceColors.accent }}
                >
                  {progress.completionPercent}%
                </Typography>
              </Stack>
              <Box
                sx={{
                  height: 8,
                  borderRadius: 99,
                  bgcolor: attendanceColors.segmentedTrack,
                  overflow: "hidden",
                  display: "flex",
                }}
              >
                <Box
                  sx={{
                    width: `${progress.presentPercent}%`,
                    bgcolor: attendanceColors.presentSolid,
                    transition: "width 0.25s ease",
                  }}
                />
                <Box
                  sx={{
                    width: `${progress.absentPercent}%`,
                    bgcolor: attendanceColors.absentSolid,
                    transition: "width 0.25s ease",
                  }}
                />
              </Box>
            </Box>

            {form.hasExistingAttendance ? (
              <Alert
                data-testid="team-attendance-existing"
                severity="info"
                sx={{ mt: 1.75, borderRadius: 2 }}
              >
                Esta frequência já tem registros. Confira as marcações antes de
                atualizar.
              </Alert>
            ) : null}

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              alignItems={{ xs: "stretch", sm: "center" }}
              sx={{ mt: 2 }}
            >
              <TextField
                label="Buscar membro"
                placeholder="Digite o nome do integrante..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                fullWidth
                size="small"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search
                        sx={{ color: "text.secondary" }}
                        aria-hidden="true"
                      />
                    </InputAdornment>
                  ),
                  endAdornment: search ? (
                    <InputAdornment position="end">
                      <Tooltip title="Limpar busca">
                        <IconButton
                          type="button"
                          size="small"
                          aria-label="Limpar busca de membro"
                          data-testid="team-attendance-search-clear"
                          onClick={() => {
                            setSearch("");
                            setPage(1);
                          }}
                        >
                          <Clear fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </InputAdornment>
                  ) : undefined,
                }}
                sx={{
                  flex: 1,
                  "& .MuiOutlinedInput-root": {
                    minHeight: ATTENDANCE_TOUCH_SIZE,
                    borderRadius: 2,
                  },
                }}
              />

              <Button
                type="button"
                variant="outlined"
                data-testid="team-attendance-bulk-present"
                startIcon={
                  <DoneAllOutlined fontSize="small" aria-hidden="true" />
                }
                disabled={disabled || !form.counts.pending}
                onClick={() =>
                  Object.values(form.memberAttendances)
                    .filter((row) => row.type === null)
                    .forEach((row) =>
                      form.handleMemberTypeChange(
                        row.member.id,
                        AttendanceType.PRESENT,
                      ),
                    )
                }
                sx={{
                  minHeight: ATTENDANCE_TOUCH_SIZE,
                  px: 2,
                  borderRadius: 2,
                  textTransform: "none",
                  fontWeight: 700,
                  whiteSpace: { sm: "nowrap" },
                  flexShrink: 0,
                  color: attendanceColors.accent,
                  borderColor: attendanceColors.softBorder,
                  bgcolor:
                    form.counts.pending > 0
                      ? attendanceColors.soft
                      : "transparent",
                  "&:hover": {
                    bgcolor: attendanceColors.soft,
                    borderColor: attendanceColors.accent,
                  },
                }}
              >
                Marcar pendentes como presentes
              </Button>
            </Stack>
          </Box>

          {visible.length > 0 ? (
            <Box
              data-testid="team-attendance-roster"
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  lg: visible.length > 1 ? "repeat(2, minmax(0, 1fr))" : "1fr",
                },
                gap: 1.5,
              }}
            >
              {visible.map((row) => (
                <AttendanceMemberRow
                  key={`${form.scheduleId}-${form.eventTypeFilter}-${row.member.id}`}
                  row={row}
                  disabled={disabled}
                  onTypeChange={(type) =>
                    form.handleMemberTypeChange(row.member.id, type)
                  }
                  onCommentChange={(comment) =>
                    form.handleMemberCommentChange(row.member.id, comment)
                  }
                />
              ))}
            </Box>
          ) : null}

          {!members.length ? (
            <Alert
              severity="info"
              data-testid="team-attendance-no-members"
              sx={{ borderRadius: 2.5 }}
              action={
                search ? (
                  <Button
                    type="button"
                    color="inherit"
                    onClick={() => {
                      setSearch("");
                      setPage(1);
                    }}
                    sx={{
                      minHeight: ATTENDANCE_TOUCH_SIZE,
                      textTransform: "none",
                      fontWeight: 700,
                    }}
                  >
                    Limpar busca
                  </Button>
                ) : undefined
              }
            >
              {search
                ? "Nenhum membro corresponde à busca."
                : "Esta equipe ainda não tem membros vinculados."}
            </Alert>
          ) : null}

          {pageCount > 1 ? (
            <Pagination
              data-testid="team-attendance-pagination"
              count={pageCount}
              page={currentPage}
              onChange={(_, value) => setPage(value)}
              size="small"
              sx={{
                display: "flex",
                justifyContent: "center",
                my: 2,
                "& .MuiPaginationItem-root": {
                  minWidth: ATTENDANCE_TOUCH_SIZE,
                  height: ATTENDANCE_TOUCH_SIZE,
                },
              }}
            />
          ) : null}
        </>
      ) : null}

      {hasLinkedMembers ? (
        <Box
          data-testid="team-attendance-save-bar"
          sx={{
            position: "sticky",
            bottom: 0,
            mt: 2.5,
            p: { xs: 1.75, sm: 2 },
            pb: "max(16px, env(safe-area-inset-bottom))",
            border: "1px solid",
            borderColor:
              form.isDirty && form.counts.pending === 0
                ? attendanceColors.accent
                : attendanceColors.border,
            bgcolor: "rgba(255, 255, 255, 0.96)",
            backdropFilter: "blur(8px)",
            boxShadow: "0 -4px 20px rgba(15, 23, 42, 0.08)",
            zIndex: 5,
            borderRadius: 3,
          }}
        >
          {form.formState.error ? (
            <Alert
              data-testid="team-attendance-error"
              severity="error"
              sx={{ mb: 1.25, borderRadius: 2 }}
            >
              {form.formState.error}
            </Alert>
          ) : null}
          {form.formState.feedback ? (
            <Alert
              data-testid="team-attendance-feedback"
              severity="success"
              sx={{ mb: 1.25, borderRadius: 2 }}
            >
              {form.formState.feedback.message}
            </Alert>
          ) : null}
          <Stack
            direction={{ xs: "column", sm: "row" }}
            gap={1.5}
            justifyContent="space-between"
            alignItems={{ xs: "stretch", sm: "center" }}
          >
            <Stack direction="row" spacing={1} alignItems="center">
              {form.isDirty && form.counts.pending === 0 ? (
                <CheckCircleOutline
                  fontSize="small"
                  sx={{ color: attendanceColors.presentSolid, flexShrink: 0 }}
                  aria-hidden="true"
                />
              ) : !form.isDirty && form.ready && form.counts.pending === 0 ? (
                <TaskAltOutlined
                  fontSize="small"
                  sx={{ color: attendanceColors.accent, flexShrink: 0 }}
                  aria-hidden="true"
                />
              ) : (
                <InfoOutlined
                  fontSize="small"
                  sx={{ color: attendanceColors.muted, flexShrink: 0 }}
                  aria-hidden="true"
                />
              )}
              <Typography
                variant="body2"
                aria-live="polite"
                fontWeight={600}
                sx={{
                  color:
                    form.isDirty && form.counts.pending === 0
                      ? attendanceColors.presentInk
                      : attendanceColors.muted,
                }}
              >
                {form.formState.loading
                  ? "Salvando, aguarde..."
                  : !form.ready
                    ? "Selecione e carregue um evento para continuar."
                    : form.counts.pending
                      ? `${form.counts.pending} membro(s) ainda por marcar`
                      : form.isDirty
                        ? "Marcações prontas para salvar"
                        : "Nenhuma alteração pendente"}
              </Typography>
            </Stack>

            <Button
              type="button"
              data-testid="team-attendance-submit"
              startIcon={
                form.formState.loading ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <SaveOutlined aria-hidden="true" />
                )
              }
              variant="contained"
              disabled={
                disabled ||
                !form.isDirty ||
                form.counts.pending > 0 ||
                !form.counts.total
              }
              onClick={() => void form.handleSubmit()}
              sx={{ ...attendancePrimarySx, px: 3.5, minWidth: { sm: 200 } }}
            >
              {form.formState.loading
                ? "Salvando..."
                : form.hasExistingAttendance
                  ? "Salvar alterações"
                  : "Salvar presenças"}
            </Button>
          </Stack>
        </Box>
      ) : null}

      <UnsavedChangesDialog
        open={pendingAction !== null}
        onStay={() => setPendingAction(null)}
        onLeave={() => {
          pendingAction?.();
          setPendingAction(null);
        }}
      />
    </Box>
  );
}
