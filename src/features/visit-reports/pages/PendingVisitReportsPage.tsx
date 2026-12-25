import React from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  Box,
  Breadcrumbs,
  Chip,
  CircularProgress,
  Link,
  Stack,
  Typography,
  Alert,
  Button,
  Paper,
  useTheme,
} from "@mui/material";
import {
  Description as DescriptionIcon,
  ArrowBack as ArrowBackIcon,
  Assignment as AssignmentIcon,
} from "@mui/icons-material";

import { useAttendancePendings } from "../../attendance/hooks/useAttendancePendings";
import { RootState } from "@/store/slices";
import {
  adminWorkspaceBleedSx,
  adminWorkspaceContentSx,
} from "@/theme/adminWorkspace";
import { UserRole } from "@/store/slices/auth/authSlice";
import { LeaderPendingView } from "../components/LeaderPendingView";
import { AdminPendingView } from "../components/AdminPendingView";
import { attendanceErrorMessage } from "@/features/attendance/errors";

const PendingVisitReportsPage = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const { visitReportPendings, visitReportPendingsCount, loading, error } =
    useAttendancePendings();
  const { user } = useSelector((state: RootState) => state.auth);

  const isLeader = user?.role === UserRole.LEADER;
  const isAdmin = user?.role === UserRole.ADMIN;

  const handleNavigateToCreateReport = () => {
    navigate("/adm/relatorios-visita");
  };

  if (loading) {
    return (
      <Box
        data-testid="visit-reports-pendings-loading"
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "60vh",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ ...adminWorkspaceBleedSx, py: { xs: 2, md: 4 } }}>
      <Box
        data-testid="visit-reports-pendings-page"
        sx={adminWorkspaceContentSx}
      >
        {/* Header Section */}
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate("/adm")}
            sx={{ color: "text.secondary", textTransform: "none" }}
          >
            Voltar
          </Button>
          <Breadcrumbs sx={{ display: { xs: "none", sm: "block" } }}>
            <Link
              underline="hover"
              color="inherit"
              onClick={() => navigate("/adm")}
              sx={{ cursor: "pointer" }}
            >
              Admin
            </Link>
            <Link
              underline="hover"
              color="inherit"
              onClick={() => navigate("/adm/relatorios-visita")}
              sx={{ cursor: "pointer" }}
            >
              Relatórios
            </Link>
            <Typography color="text.primary">Pendências</Typography>
          </Breadcrumbs>
        </Stack>

        <Stack
          direction={{ xs: "column", md: "row" }}
          alignItems={{ xs: "flex-start", md: "center" }}
          justifyContent="space-between"
          sx={{ mb: 4, gap: 2 }}
        >
          <Box>
            <Typography
              variant="h4"
              fontWeight="bold"
              sx={{
                color: "primary.main",
                mb: 1,
                fontSize: { xs: "1.75rem", md: "2.125rem" },
              }}
            >
              Relatórios Pendentes
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {isLeader
                ? "Confira abaixo os relatórios que você precisa preencher."
                : "Gerencie os relatórios de visita que ainda precisam ser enviados pelas equipes."}
            </Typography>
          </Box>
          {visitReportPendingsCount > 0 && (
            <Chip
              icon={<AssignmentIcon sx={{ color: "inherit !important" }} />}
              label={`${visitReportPendingsCount} pendentes`}
              color="warning"
              sx={{
                fontWeight: "bold",
                fontSize: "0.9rem",
                py: 2.5,
                pl: 1,
                borderRadius: 3,
                width: { xs: "100%", md: "auto" },
                boxShadow: theme.shadows[2],
              }}
            />
          )}
        </Stack>

        {Boolean(error) && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {attendanceErrorMessage(error, "Erro ao carregar pendências.")}
          </Alert>
        )}

        {visitReportPendingsCount === 0 ? (
          <Paper
            data-testid="visit-reports-pendings-empty"
            variant="outlined"
            sx={{
              textAlign: "center",
              py: 8,
              borderRadius: 4,
              borderStyle: "dashed",
              bgcolor: "background.default",
            }}
          >
            <DescriptionIcon
              sx={{ fontSize: 60, color: "text.disabled", mb: 2 }}
            />
            <Typography variant="h6" color="text.secondary" gutterBottom>
              Tudo em dia!
            </Typography>
            <Typography variant="body2" color="text.disabled">
              Não há relatórios pendentes no momento.
            </Typography>
          </Paper>
        ) : (
          <Box data-testid="visit-reports-pendings-list">
            {isLeader && (
              <LeaderPendingView
                pendings={visitReportPendings}
                onNavigate={handleNavigateToCreateReport}
              />
            )}
            {isAdmin && (
              <AdminPendingView
                pendings={visitReportPendings}
                onNavigate={handleNavigateToCreateReport}
              />
            )}
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default PendingVisitReportsPage;
