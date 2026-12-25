import ChevronRight from "@mui/icons-material/ChevronRight";
import AssignmentTurnedInOutlined from "@mui/icons-material/AssignmentTurnedInOutlined";
import {
  Box,
  Stack,
  Button,
  Paper,
  Typography,
  useMediaQuery,
  useTheme,
  Alert,
} from "@mui/material";
import { Link } from "react-router-dom";
import type { useActivePendings } from "../hooks/useActivePendings";
import { useAttendancePendingForm } from "@/components/NavBar/completeProfileAlert/useAttendancePendingForm";
import PendingAttendanceDialog from "@/components/NavBar/completeProfileAlert/PendingAttendanceDialog";
import {
  LEADER_PENDINGS_ROUTE,
  VISIT_REPORT_PENDINGS_ROUTE,
} from "@/components/NavBar/completeProfileAlert/constants";
export function ActivePendingsBanner({
  pending,
  alerts,
  count,
}: ReturnType<typeof useActivePendings>) {
  const form = useAttendancePendingForm(pending.memberPendings);
  const mobile = useMediaQuery(useTheme().breakpoints.down("sm"));
  const warning = pending.error ? (
    <Alert
      severity="warning"
      data-testid="notifications-pending-error"
      action={
        <Button onClick={() => void pending.refetch()}>Tentar novamente</Button>
      }
    >
      Não foi possível carregar as pendências.
    </Alert>
  ) : null;
  if (!count) return warning;
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 1.5,
        "& .MuiButton-root": {
          justifyContent: "space-between",
          textAlign: "left",
          px: 1.25,
          color: "#48524d",
          lineHeight: 1.4,
          "&:hover": { bgcolor: "#f1f5f2" },
        },
      }}
      data-testid="notifications-pendings"
    >
      {warning}
      <Stack
        direction="row"
        alignItems="center"
        gap={1}
        sx={{ px: 1.25, py: 1, mb: 0.5 }}
      >
        <AssignmentTurnedInOutlined fontSize="small" />
        <Typography fontWeight={700}>Pendências</Typography>
        <Box
          sx={{
            ml: "auto",
            fontSize: 13,
            bgcolor: "#edf1ee",
            px: 1,
            py: 0.25,
            borderRadius: "6px",
            fontWeight: 600,
          }}
        >
          {count.toLocaleString("pt-BR")}
        </Box>
      </Stack>
      <Stack>
        {pending.memberPendingsCount > 0 && (
          <Button
            data-testid="notifications-personal-attendance"
            onClick={form.open}
          >
            Sua presença pendente ({pending.memberPendingsCount})
          </Button>
        )}
        {pending.leaderPendingsCount > 0 && (
          <Button component={Link} to={LEADER_PENDINGS_ROUTE}>
            Presença da equipe{" "}
            <strong>
              {pending.leaderPendingsCount.toLocaleString("pt-BR")}
            </strong>
          </Button>
        )}
        {pending.visitReportPendingsCount > 0 && (
          <Button component={Link} to={VISIT_REPORT_PENDINGS_ROUTE}>
            Relatórios{" "}
            <strong>
              {pending.visitReportPendingsCount.toLocaleString("pt-BR")}
            </strong>
          </Button>
        )}
        {alerts.map((a) => (
          <Button
            endIcon={<ChevronRight />}
            data-testid="notifications-profile-link"
            key={a.id}
            component={Link}
            to={a.to ?? "/perfil"}
          >
            {a.message.replace(/\.$/, "")}
          </Button>
        ))}
      </Stack>
      <PendingAttendanceDialog
        form={form}
        pendings={pending.memberPendings}
        loading={pending.loading}
        isMobile={mobile}
      />
    </Paper>
  );
}
