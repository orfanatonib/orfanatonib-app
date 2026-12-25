import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import Close from "@mui/icons-material/Close";
import OpenInNew from "@mui/icons-material/OpenInNew";
import { Link } from "react-router-dom";
import { ATTENDANCE_TOUCH_SIZE } from "../constants";
import { AttendanceType } from "../types";
import { formatDateBR } from "../utils";
import { attendanceTeamPath } from "../workspace.utils";
import type { AttendanceHistoryEntry } from "../workspace.types";
import { attendanceColors, attendancePrimarySx } from "@/theme/attendance";
import AttendanceCategoryBadge from "./AttendanceCategoryBadge";

interface AttendanceHistoryDetailDialogProps {
  entry: AttendanceHistoryEntry | null;
  onClose: () => void;
}

export default function AttendanceHistoryDetailDialog({
  entry,
  onClose,
}: AttendanceHistoryDetailDialogProps) {
  const isTabletUp = useMediaQuery(useTheme().breakpoints.up("sm"));

  return (
    <Dialog
      open={Boolean(entry)}
      onClose={onClose}
      fullScreen={!isTabletUp}
      fullWidth
      maxWidth="sm"
      data-testid="attendance-history-detail-dialog"
    >
      {entry ? (
        <>
          <DialogTitle
            sx={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 1.5,
              pb: 1.5,
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                sx={{ mb: 0.5 }}
              >
                <AttendanceCategoryBadge category={entry.schedule.category} />
                <Typography
                  variant="caption"
                  color="text.secondary"
                  fontWeight={600}
                >
                  Encontro #{entry.schedule.visitNumber} ·{" "}
                  {formatDateBR(entry.schedule.date)}
                </Typography>
              </Stack>
              <Typography
                variant="h6"
                fontWeight={800}
                sx={{ color: attendanceColors.ink }}
              >
                {entry.shelter.shelterName} · Equipe {entry.team.teamNumber}
              </Typography>
            </Box>
            <IconButton
              aria-label="Fechar detalhes da chamada"
              onClick={onClose}
              data-testid="attendance-history-detail-close"
              sx={{
                width: ATTENDANCE_TOUCH_SIZE,
                height: ATTENDANCE_TOUCH_SIZE,
                flexShrink: 0,
              }}
            >
              <Close />
            </IconButton>
          </DialogTitle>

          <DialogContent dividers>
            {entry.schedule.lessonContent ? (
              <Box sx={{ mb: 2 }}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  fontWeight={700}
                >
                  CONTEÚDO / LIÇÃO
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ mt: 0.25, overflowWrap: "anywhere" }}
                >
                  {entry.schedule.lessonContent}
                </Typography>
              </Box>
            ) : null}

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                gap: 1,
                mb: 2,
              }}
            >
              <Box
                sx={{
                  p: 1.25,
                  borderRadius: 2,
                  bgcolor: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  textAlign: "center",
                }}
              >
                <Typography variant="h6" fontWeight={800} color="success.dark">
                  {entry.schedule.presentCount}
                </Typography>
                <Typography
                  variant="caption"
                  color="success.dark"
                  fontWeight={700}
                >
                  Presentes
                </Typography>
              </Box>
              <Box
                sx={{
                  p: 1.25,
                  borderRadius: 2,
                  bgcolor: "#fef2f2",
                  border: "1px solid #fecaca",
                  textAlign: "center",
                }}
              >
                <Typography variant="h6" fontWeight={800} color="error.dark">
                  {entry.schedule.absentCount}
                </Typography>
                <Typography
                  variant="caption"
                  color="error.dark"
                  fontWeight={700}
                >
                  Faltas
                </Typography>
              </Box>
              <Box
                sx={{
                  p: 1.25,
                  borderRadius: 2,
                  bgcolor:
                    entry.schedule.pendingCount > 0 ? "#fffbeb" : "#f8fafc",
                  border: "1px solid",
                  borderColor:
                    entry.schedule.pendingCount > 0
                      ? "#fde68a"
                      : attendanceColors.border,
                  textAlign: "center",
                }}
              >
                <Typography
                  variant="h6"
                  fontWeight={800}
                  color={
                    entry.schedule.pendingCount > 0
                      ? "warning.dark"
                      : "text.secondary"
                  }
                >
                  {entry.schedule.pendingCount}
                </Typography>
                <Typography
                  variant="caption"
                  color={
                    entry.schedule.pendingCount > 0
                      ? "warning.dark"
                      : "text.secondary"
                  }
                  fontWeight={700}
                >
                  Pendentes
                </Typography>
              </Box>
            </Box>

            <Divider sx={{ mb: 1.5 }} />

            <Typography
              variant="subtitle2"
              fontWeight={800}
              sx={{ mb: 1, color: attendanceColors.ink }}
            >
              Registros da chamada ({entry.schedule.attendanceRecords.length})
            </Typography>

            {entry.schedule.attendanceRecords.length === 0 ? (
              <Box
                data-testid="attendance-history-detail-empty"
                sx={{
                  p: 2.5,
                  borderRadius: 2,
                  bgcolor: attendanceColors.background,
                  textAlign: "center",
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  Nenhuma presença registrada neste encontro.
                </Typography>
              </Box>
            ) : (
              <Stack
                component="ul"
                spacing={1}
                data-testid="attendance-history-detail-records"
                sx={{ p: 0, m: 0, listStyle: "none" }}
              >
                {entry.schedule.attendanceRecords.map((record) => {
                  const isPresent = record.type === AttendanceType.PRESENT;
                  return (
                    <Box
                      component="li"
                      key={record.id}
                      data-testid={`attendance-history-detail-record-${record.id}`}
                      sx={{
                        p: 1.25,
                        borderRadius: 2,
                        border: "1px solid",
                        borderColor: attendanceColors.border,
                      }}
                    >
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        gap={1}
                      >
                        <Typography
                          fontWeight={600}
                          sx={{ overflowWrap: "anywhere" }}
                        >
                          {record.memberName}
                        </Typography>
                        <Chip
                          size="small"
                          label={isPresent ? "Presente" : "Faltou"}
                          color={isPresent ? "success" : "error"}
                          variant={isPresent ? "filled" : "outlined"}
                          sx={{ fontWeight: 700, flexShrink: 0 }}
                        />
                      </Stack>
                      {record.comment ? (
                        <Typography
                          variant="body2"
                          sx={{
                            mt: 0.5,
                            color: attendanceColors.muted,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {record.comment}
                        </Typography>
                      ) : null}
                    </Box>
                  );
                })}
              </Stack>
            )}
          </DialogContent>

          <DialogActions
            sx={{
              p: 2,
              gap: 1,
              flexDirection: { xs: "column-reverse", sm: "row" },
              "& > *": { width: { xs: "100%", sm: "auto" }, m: "0 !important" },
            }}
          >
            <Button
              onClick={onClose}
              sx={{
                minHeight: ATTENDANCE_TOUCH_SIZE,
                textTransform: "none",
                fontWeight: 600,
              }}
            >
              Fechar
            </Button>
            <Button
              component={Link}
              to={attendanceTeamPath(
                entry.team.teamId,
                entry.schedule.scheduleId,
                entry.schedule.category,
              )}
              variant="contained"
              endIcon={<OpenInNew fontSize="small" />}
              data-testid="attendance-history-detail-open-team"
              sx={attendancePrimarySx}
            >
              Abrir frequência da equipe
            </Button>
          </DialogActions>
        </>
      ) : null}
    </Dialog>
  );
}
