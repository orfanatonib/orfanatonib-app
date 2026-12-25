import { Box, Button, Chip, Tooltip, Typography } from "@mui/material";
import EditNoteOutlined from "@mui/icons-material/EditNoteOutlined";
import { Link } from "react-router-dom";
import type { AdminTableColumn } from "@/components/common/admin-shell";
import { AttendancePendingsSortKey } from "../constants";
import { formatDateBR } from "../utils";
import { attendanceTeamPath } from "../workspace.utils";
import type { AttendancePendingEntry } from "../workspace.types";
import { attendanceColors, attendancePrimarySx } from "@/theme/attendance";
import AttendanceCategoryBadge from "./AttendanceCategoryBadge";

const CLAMP_TWO_SX = {
  display: "-webkit-box",
  WebkitLineClamp: 2,
  WebkitBoxOrient: "vertical",
  overflow: "hidden",
  overflowWrap: "anywhere",
} as const;

export function buildPendingColumns(): AdminTableColumn<AttendancePendingEntry>[] {
  return [
    {
      key: "date",
      header: "Data",
      sortKey: AttendancePendingsSortKey.DATE,
      width: "132px",
      render: (entry) => (
        <Box
          data-testid={`attendance-pending-${entry.pending.scheduleId}-${entry.pending.category}`}
          sx={{ whiteSpace: "nowrap" }}
        >
          <Typography
            variant="body2"
            fontWeight={700}
            sx={{ color: attendanceColors.ink }}
          >
            {formatDateBR(entry.pending.date)}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Encontro #{entry.pending.visitNumber}
          </Typography>
        </Box>
      ),
    },
    {
      key: "category",
      header: "Tipo",
      sortKey: AttendancePendingsSortKey.CATEGORY,
      width: "120px",
      render: (entry) => (
        <AttendanceCategoryBadge category={entry.pending.category} />
      ),
    },
    {
      key: "shelter",
      header: "Abrigo / Equipe",
      sortKey: AttendancePendingsSortKey.SHELTER,
      render: (entry) => (
        <Box sx={{ minWidth: 160, maxWidth: 260 }}>
          <Typography
            variant="body2"
            fontWeight={700}
            title={entry.team.shelterName}
            sx={{ ...CLAMP_TWO_SX, color: attendanceColors.ink }}
          >
            {entry.team.shelterName}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {entry.team.teamName}
          </Typography>
        </Box>
      ),
    },
    {
      key: "lesson",
      header: "Conteúdo",
      render: (entry) => {
        const lesson = entry.pending.lessonContent?.trim();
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
            {entry.pending.location ? (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mt: 0.25 }}
              >
                {entry.pending.location}
              </Typography>
            ) : null}
          </Box>
        );
      },
    },
    {
      key: "pending",
      header: "Sem registro",
      sortKey: AttendancePendingsSortKey.PENDING,
      width: "210px",
      render: (entry) => {
        const count = entry.pending.pendingMembers.length;
        const total = entry.pending.totalMembers;
        const names = entry.pending.pendingMembers
          .map((member) => member.memberName)
          .join(", ");
        const chip = (
          <Chip
            size="small"
            color="warning"
            variant="outlined"
            label={
              total > 0
                ? `${count} de ${total} sem registro`
                : `${count} membro(s) sem registro`
            }
            sx={{ fontWeight: 700 }}
          />
        );
        return names ? (
          <Tooltip title={`Pendentes: ${names}`} placement="top" arrow>
            <span>{chip}</span>
          </Tooltip>
        ) : (
          chip
        );
      },
    },
    {
      key: "actions",
      header: "Ação",
      align: "right",
      width: "190px",
      render: (entry) => (
        <Button
          component={Link}
          to={attendanceTeamPath(
            entry.team.teamId,
            entry.pending.scheduleId,
            entry.pending.category,
          )}
          size="small"
          variant="contained"
          startIcon={<EditNoteOutlined fontSize="small" />}
          data-testid={`attendance-pending-fill-${entry.id}`}
          sx={{
            ...attendancePrimarySx,
            minHeight: 38,
            px: 1.75,
            whiteSpace: "nowrap",
          }}
        >
          Preencher presença
        </Button>
      ),
    },
  ];
}
