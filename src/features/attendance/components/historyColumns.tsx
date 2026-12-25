import {
  Box,
  Button,
  Chip,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import OpenInNew from "@mui/icons-material/OpenInNew";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import { Link } from "react-router-dom";
import type { AdminTableColumn } from "@/components/common/admin-shell";
import { AttendanceHistorySortKey, ATTENDANCE_TOUCH_SIZE } from "../constants";
import { formatDateBR } from "../utils";
import { attendanceTeamPath } from "../workspace.utils";
import type { AttendanceHistoryEntry } from "../workspace.types";
import { attendanceColors } from "@/theme/attendance";
import AttendanceCategoryBadge from "./AttendanceCategoryBadge";

interface BuildHistoryColumnsParams {
  onView: (entry: AttendanceHistoryEntry) => void;
}

const CLAMP_TWO_SX = {
  display: "-webkit-box",
  WebkitLineClamp: 2,
  WebkitBoxOrient: "vertical",
  overflow: "hidden",
  overflowWrap: "anywhere",
} as const;

export function buildHistoryColumns({
  onView,
}: BuildHistoryColumnsParams): AdminTableColumn<AttendanceHistoryEntry>[] {
  return [
    {
      key: "date",
      header: "Data",
      sortKey: AttendanceHistorySortKey.DATE,
      width: "132px",
      render: (entry) => (
        <Box
          data-testid={`attendance-history-event-${entry.schedule.scheduleId}-${entry.schedule.category}`}
          sx={{ whiteSpace: "nowrap" }}
        >
          <Typography
            variant="body2"
            fontWeight={700}
            sx={{ color: attendanceColors.ink }}
          >
            {formatDateBR(entry.schedule.date)}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Encontro #{entry.schedule.visitNumber}
          </Typography>
        </Box>
      ),
    },
    {
      key: "category",
      header: "Tipo",
      sortKey: AttendanceHistorySortKey.CATEGORY,
      width: "120px",
      render: (entry) => (
        <AttendanceCategoryBadge category={entry.schedule.category} />
      ),
    },
    {
      key: "shelter",
      header: "Abrigo / Equipe",
      sortKey: AttendanceHistorySortKey.SHELTER,
      render: (entry) => (
        <Box sx={{ minWidth: 160, maxWidth: 260 }}>
          <Typography
            variant="body2"
            fontWeight={700}
            title={entry.shelter.shelterName}
            sx={{ ...CLAMP_TWO_SX, color: attendanceColors.ink }}
          >
            {entry.shelter.shelterName}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Equipe {entry.team.teamNumber}
          </Typography>
        </Box>
      ),
    },
    {
      key: "lesson",
      header: "Conteúdo",
      render: (entry) => {
        const lesson = entry.schedule.lessonContent?.trim();
        const place = entry.schedule.meetingRoom || entry.schedule.location;
        return (
          <Box sx={{ minWidth: 180, maxWidth: 320 }}>
            {lesson ? (
              <Tooltip title={lesson} placement="top-start" arrow>
                <Typography variant="body2" sx={CLAMP_TWO_SX}>
                  {lesson}
                </Typography>
              </Tooltip>
            ) : (
              <Typography variant="body2" color="text.disabled">
                Sem descrição
              </Typography>
            )}
            {place ? (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mt: 0.25 }}
              >
                {place}
              </Typography>
            ) : null}
          </Box>
        );
      },
    },
    {
      key: "counts",
      header: "Frequência",
      sortKey: AttendanceHistorySortKey.PRESENT,
      width: "250px",
      render: (entry) => {
        const { presentCount, absentCount, pendingCount } = entry.schedule;
        return (
          <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap">
            <Chip
              size="small"
              label={`${presentCount} pres.`}
              color={presentCount > 0 ? "success" : "default"}
              variant={presentCount > 0 ? "filled" : "outlined"}
              sx={{ fontWeight: 600 }}
            />
            <Chip
              size="small"
              label={`${absentCount} faltas`}
              color={absentCount > 0 ? "error" : "default"}
              variant="outlined"
              sx={{ fontWeight: 600 }}
            />
            <Chip
              size="small"
              label={`${pendingCount} pend.`}
              color={pendingCount > 0 ? "warning" : "default"}
              variant={pendingCount > 0 ? "filled" : "outlined"}
              sx={{ fontWeight: 600 }}
            />
          </Stack>
        );
      },
    },
    {
      key: "actions",
      header: "Ações",
      align: "right",
      width: "190px",
      render: (entry) => (
        <Stack
          direction="row"
          spacing={0.75}
          justifyContent="flex-end"
          alignItems="center"
        >
          <Button
            size="small"
            variant="outlined"
            startIcon={<VisibilityOutlined fontSize="small" />}
            onClick={() => onView(entry)}
            data-testid={`attendance-history-view-${entry.id}`}
            sx={{
              minHeight: 38,
              textTransform: "none",
              fontWeight: 700,
              whiteSpace: "nowrap",
              borderColor: attendanceColors.border,
              color: attendanceColors.accent,
              "&:hover": {
                borderColor: attendanceColors.accent,
                bgcolor: attendanceColors.soft,
              },
            }}
          >
            Ver chamada
          </Button>
          <Tooltip title="Abrir frequência da equipe">
            <IconButton
              component={Link}
              to={attendanceTeamPath(
                entry.team.teamId,
                entry.schedule.scheduleId,
                entry.schedule.category,
              )}
              aria-label="Abrir frequência da equipe"
              data-testid={`attendance-history-open-team-${entry.id}`}
              sx={{
                width: ATTENDANCE_TOUCH_SIZE,
                height: ATTENDANCE_TOUCH_SIZE,
                color: attendanceColors.accent,
              }}
            >
              <OpenInNew fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ];
}
