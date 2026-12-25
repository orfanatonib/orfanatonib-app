import { useCallback } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import ArrowBack from "@mui/icons-material/ArrowBack";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import {
  Link,
  useNavigate,
  useOutletContext,
  useParams,
} from "react-router-dom";
import { attendanceCardSx, attendanceColors } from "@/theme/attendance";
import {
  getSheltersTeamsMembers,
  getTeamMembers,
  getTeamSchedules,
} from "../api";
import { useAttendanceResource } from "../hooks/useAttendanceResource";
import {
  ATTENDANCE_PATHS,
  ATTENDANCE_ROUTE_SKELETON_HEIGHTS,
  ATTENDANCE_TOUCH_SIZE,
} from "../constants";
import type {
  AttendanceLayoutContext,
  AttendanceSelection,
} from "../workspace.types";
import TeamMemberAttendance from "../components/TeamMemberAttendance";

export default function AttendanceTeamPage() {
  const { teamId = "" } = useParams();
  const navigate = useNavigate();
  const { setBusy } = useOutletContext<AttendanceLayoutContext>();

  const load = useCallback(async (): Promise<AttendanceSelection | null> => {
    const hierarchy = await getSheltersTeamsMembers();
    const shelter = hierarchy.find((item) =>
      item.teams.some((team) => team.teamId === teamId),
    );
    const team = shelter?.teams.find((item) => item.teamId === teamId);
    if (!shelter || !team) return null;
    const [members, schedules] = await Promise.all([
      getTeamMembers(teamId),
      getTeamSchedules(teamId),
    ]);
    return { shelter, team: { ...team, members: members.members }, schedules };
  }, [teamId]);

  const resource = useAttendanceResource(load);

  return (
    <Box data-testid="attendance-team-route" sx={{ minWidth: 0 }}>
      {resource.loading ? (
        <Stack data-testid="attendance-team-loading" spacing={2}>
          {ATTENDANCE_ROUTE_SKELETON_HEIGHTS.map((height, step) => (
            <Skeleton
              key={`${height}-${step}`}
              height={height}
              variant="rounded"
              sx={{ borderRadius: 3 }}
            />
          ))}
        </Stack>
      ) : resource.error ? (
        <Alert
          data-testid="attendance-team-error"
          severity="error"
          sx={{ borderRadius: 2.5 }}
          action={
            <Button
              type="button"
              onClick={resource.reload}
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
          {resource.error}
        </Alert>
      ) : resource.data ? (
        <TeamMemberAttendance
          key={teamId}
          {...resource.data}
          onBack={() => navigate(ATTENDANCE_PATHS.register)}
          onAttendanceRegistered={() => undefined}
          onBusyChange={setBusy}
        />
      ) : (
        <Box
          data-testid="attendance-team-not-found"
          sx={{
            ...attendanceCardSx,
            py: { xs: 4, sm: 5 },
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 1.5,
          }}
        >
          <Avatar
            sx={{
              width: 56,
              height: 56,
              bgcolor: attendanceColors.soft,
              color: attendanceColors.accent,
            }}
          >
            <GroupsOutlined />
          </Avatar>
          <Typography
            variant="subtitle1"
            fontWeight={800}
            sx={{ color: attendanceColors.ink }}
          >
            Equipe não encontrada ou indisponível para seu acesso.
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ maxWidth: 440 }}
          >
            Verifique se o link está correto ou selecione uma equipe disponível
            na listagem.
          </Typography>
          <Button
            component={Link}
            to={ATTENDANCE_PATHS.register}
            variant="outlined"
            startIcon={<ArrowBack fontSize="small" />}
            sx={{
              mt: 0.5,
              minHeight: ATTENDANCE_TOUCH_SIZE,
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 700,
              color: attendanceColors.accent,
              borderColor: attendanceColors.border,
            }}
          >
            Escolher outra equipe
          </Button>
        </Box>
      )}
    </Box>
  );
}
