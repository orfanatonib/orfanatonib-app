import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import EditNoteOutlined from "@mui/icons-material/EditNoteOutlined";
import { Link } from "react-router-dom";
import { EventCategory } from "../types";
import { formatDateBR } from "../utils";
import { attendanceTeamPath } from "../workspace.utils";
import type { AttendancePendingEntry } from "../workspace.types";
import {
  attendanceCardSx,
  attendanceColors,
  attendancePrimarySx,
} from "@/theme/attendance";
import AttendanceCategoryBadge from "./AttendanceCategoryBadge";

interface AttendancePendingCardProps {
  entry: AttendancePendingEntry;
}

export default function AttendancePendingCard({
  entry,
}: AttendancePendingCardProps) {
  const { team, pending } = entry;
  const kindLabel =
    pending.category === EventCategory.VISIT ? "Visita" : "Reunião";

  return (
    <Box
      data-testid={`attendance-pending-${pending.scheduleId}-${pending.category}`}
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
          <AttendanceCategoryBadge category={pending.category} />
          <Chip
            size="small"
            color="warning"
            variant="outlined"
            label={`${pending.pendingMembers.length} membro(s) sem registro`}
            sx={{ fontWeight: 700 }}
          />
        </Stack>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: "block" }}
        >
          {team.shelterName} · {team.teamName}
        </Typography>
        <Typography
          component="h3"
          variant="subtitle1"
          fontWeight={800}
          sx={{ color: attendanceColors.ink }}
        >
          {kindLabel} · {formatDateBR(pending.date)}
        </Typography>
        {pending.lessonContent ? (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 0.75, overflowWrap: "anywhere" }}
          >
            {pending.lessonContent}
          </Typography>
        ) : null}
      </Box>

      <Button
        component={Link}
        to={attendanceTeamPath(
          team.teamId,
          pending.scheduleId,
          pending.category,
        )}
        variant="contained"
        startIcon={<EditNoteOutlined />}
        data-testid={`attendance-pending-card-fill-${entry.id}`}
        sx={{ ...attendancePrimarySx, width: "100%" }}
      >
        Preencher presença
      </Button>
    </Box>
  );
}
