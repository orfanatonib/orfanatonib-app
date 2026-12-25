import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import OpenInNew from "@mui/icons-material/OpenInNew";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import { Link } from "react-router-dom";
import { ATTENDANCE_TOUCH_SIZE } from "../constants";
import { EventCategory } from "../types";
import { formatDateBR } from "../utils";
import { attendanceTeamPath } from "../workspace.utils";
import type { AttendanceHistoryEntry } from "../workspace.types";
import { attendanceCardSx, attendanceColors } from "@/theme/attendance";
import AttendanceCategoryBadge from "./AttendanceCategoryBadge";

interface AttendanceHistoryCardProps {
  entry: AttendanceHistoryEntry;
  onView: (entry: AttendanceHistoryEntry) => void;
}

export default function AttendanceHistoryCard({
  entry,
  onView,
}: AttendanceHistoryCardProps) {
  const { shelter, team, schedule } = entry;
  const kindLabel =
    schedule.category === EventCategory.VISIT ? "Visita" : "Reunião";

  return (
    <Box
      data-testid={`attendance-history-event-${schedule.scheduleId}-${schedule.category}`}
      sx={{
        ...attendanceCardSx,
        p: 2,
        width: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: 1.5,
      }}
    >
      <Box>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          gap={1}
          sx={{ mb: 0.75 }}
        >
          <AttendanceCategoryBadge category={schedule.category} />
          <Typography variant="caption" color="text.secondary" fontWeight={600}>
            Encontro #{schedule.visitNumber}
          </Typography>
        </Stack>
        <Typography
          variant="caption"
          sx={{ color: attendanceColors.muted, display: "block" }}
        >
          {shelter.shelterName} · Equipe {team.teamNumber}
        </Typography>
        <Typography fontWeight={800} sx={{ color: attendanceColors.ink }}>
          {kindLabel} · {formatDateBR(schedule.date)}
        </Typography>
        {schedule.lessonContent ? (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 0.75, overflowWrap: "anywhere" }}
          >
            {schedule.lessonContent}
          </Typography>
        ) : null}
        <Stack
          direction="row"
          useFlexGap
          flexWrap="wrap"
          gap={0.75}
          sx={{ mt: 1.25 }}
        >
          <Chip
            size="small"
            label={`${schedule.presentCount} presentes`}
            color="success"
            variant="outlined"
          />
          <Chip
            size="small"
            label={`${schedule.absentCount} faltas`}
            color="error"
            variant="outlined"
          />
          <Chip
            size="small"
            label={`${schedule.pendingCount} pendentes`}
            color={schedule.pendingCount > 0 ? "warning" : "default"}
            variant="outlined"
          />
        </Stack>
      </Box>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
        <Button
          variant="outlined"
          startIcon={<VisibilityOutlined />}
          onClick={() => onView(entry)}
          data-testid={`attendance-history-card-view-${entry.id}`}
          sx={{
            minHeight: ATTENDANCE_TOUCH_SIZE,
            flex: 1,
            textTransform: "none",
            fontWeight: 700,
            color: attendanceColors.accent,
            borderColor: attendanceColors.border,
          }}
        >
          Ver chamada
        </Button>
        <Button
          component={Link}
          to={attendanceTeamPath(
            team.teamId,
            schedule.scheduleId,
            schedule.category,
          )}
          variant="contained"
          endIcon={<OpenInNew fontSize="small" />}
          data-testid={`attendance-history-card-open-${entry.id}`}
          sx={{
            minHeight: ATTENDANCE_TOUCH_SIZE,
            flex: 1,
            textTransform: "none",
            fontWeight: 700,
            bgcolor: attendanceColors.accent,
            "&:hover": { bgcolor: "#104b47" },
          }}
        >
          Abrir frequência da equipe
        </Button>
      </Stack>
    </Box>
  );
}
