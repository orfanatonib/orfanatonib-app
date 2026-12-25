import type { RootState } from "@/store/slices";
import * as React from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  FormControlLabel,
  Stack,
  Switch,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
  Chip,
} from "@mui/material";
import {
  Save,
  CheckCircle,
  RadioButtonUnchecked,
  AddCircleOutline,
  EditOutlined,
  EventAvailable,
} from "@mui/icons-material";
import { alpha } from "@mui/material/styles";
import { useSelector, useDispatch } from "react-redux";
import { UserRole, fetchCurrentUser } from "@/store/slices/auth/authSlice";
import { AppDispatch } from "@/store/slices";
import type {
  CreatePagelaPayload,
  Pagela,
  UpdatePagelaPayload,
} from "../types";
import { todayISO, toLabelVisit } from "../utils";
import { logger } from "@/utils/logger";

type Props = {
  shelteredName?: string;
  current?: Pagela | null;
  shelteredId: string;
  year: number;
  visit: number;
  memberProfileId?: string | null;
  onCreate: (p: CreatePagelaPayload) => Promise<void>;
  onUpdate: (id: string, p: UpdatePagelaPayload) => Promise<void>;
  onOpenForm?: (mode: "create" | "edit") => void;
};

const titleSx = {
  fontWeight: 900,
  lineHeight: 1.2,
  fontSize: { xs: ".9rem", md: "1.15rem" },
} as const;

function formatDateBRLong(date = new Date()) {
  const dd = String(date.getDate()).padStart(2, "0");
  const months = [
    "janeiro",
    "fevereiro",
    "março",
    "abril",
    "maio",
    "junho",
    "julho",
    "agosto",
    "setembro",
    "outubro",
    "novembro",
    "dezembro",
  ];
  const month = months[date.getMonth()];
  const monthCap = month.charAt(0).toUpperCase() + month.slice(1);
  const yyyy = date.getFullYear();
  return `${dd} de ${monthCap} ${yyyy}`;
}

export default function PagelaQuickCard({
  shelteredName,
  current,
  shelteredId,
  year,
  visit,
  memberProfileId,
  onCreate,
  onUpdate,
  onOpenForm,
}: Props) {
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down("sm"));
  const isNew = !current?.id;

  const [present, setPresent] = React.useState(current?.present ?? false);
  const [notes, setNotes] = React.useState(current?.notes ?? "");

  React.useEffect(() => {
    setPresent(current?.present ?? false);
    setNotes(current?.notes ?? "");
  }, [current]);

  const dispatch = useDispatch<AppDispatch>();
  const user = useSelector((s: RootState) => s?.auth?.user);
  const userRole = user?.role;
  const isMember = userRole === UserRole.MEMBER;
  const isLeader = userRole === UserRole.LEADER;

  React.useEffect(() => {
    const refreshUserData = async () => {
      if (
        (isMember && !user?.memberProfile?.id) ||
        (isLeader && !user?.leaderProfile?.id)
      ) {
        try {
          await dispatch(fetchCurrentUser()).unwrap();
        } catch (err: unknown) {
          logger.warn(
            "PagelaQuickCard: Failed to refresh user data",
            undefined,
            err,
          );
        }
      }
    };

    refreshUserData();
  }, [
    dispatch,
    isMember,
    isLeader,
    user?.memberProfile?.id,
    user?.leaderProfile?.id,
  ]);

  const memberProfileIdFromRedux = isMember
    ? (user?.memberProfile?.id ?? null)
    : null;
  const leaderProfileIdFromRedux = isLeader
    ? (user?.leaderProfile?.id ?? null)
    : null;

  const effectiveMemberProfileId = isMember
    ? (memberProfileIdFromRedux ?? memberProfileId ?? null)
    : null;
  const effectiveLeaderProfileId = isLeader
    ? (leaderProfileIdFromRedux ?? null)
    : null;

  const handleSave = async () => {
    let finalMemberProfileId = effectiveMemberProfileId;
    let finalLeaderProfileId = effectiveLeaderProfileId;

    if (isMember && !finalMemberProfileId) {
      try {
        const updatedUser = await dispatch(fetchCurrentUser()).unwrap();
        finalMemberProfileId = updatedUser?.memberProfile?.id ?? null;
      } catch (err: unknown) {
        logger.warn(
          "PagelaQuickCard: Failed to fetch member profile for save",
          undefined,
          err,
        );
      }
    } else if (isLeader && !finalLeaderProfileId) {
      try {
        const updatedUser = await dispatch(fetchCurrentUser()).unwrap();
        finalLeaderProfileId = updatedUser?.leaderProfile?.id ?? null;
      } catch (err: unknown) {
        logger.warn(
          "PagelaQuickCard: Failed to fetch leader profile for save",
          undefined,
          err,
        );
      }
    }

    const referenceDate = todayISO();

    const payloadCommon: Omit<CreatePagelaPayload, "shelteredId"> = {
      referenceDate,
      year,
      visit,
      present,
      notes,
    };

    if (isMember && finalMemberProfileId) {
      payloadCommon.memberProfileId = finalMemberProfileId;
    } else if (isLeader && finalLeaderProfileId) {
      payloadCommon.leaderProfileId = finalLeaderProfileId;
    } else {
      return;
    }

    if (current?.id) {
      await onUpdate(current.id, payloadCommon);
    } else {
      await onCreate({
        shelteredId,
        ...payloadCommon,
      });
    }
  };

  const ChipYes = (props: import("@mui/material").ChipProps) => (
    <Chip
      size="small"
      color="success"
      icon={<CheckCircle sx={{ fontSize: 16 }} />}
      {...props}
    />
  );
  const ChipNo = (props: import("@mui/material").ChipProps) => (
    <Chip
      size="small"
      variant="outlined"
      icon={<RadioButtonUnchecked sx={{ fontSize: 16 }} />}
      {...props}
    />
  );

  const chipMobileSx = {
    width: "100%",
    px: 0.5,
    height: 28,
    borderRadius: 2,
    "& .MuiChip-label": {
      px: 0.75,
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
      fontWeight: 700,
    },
    "& .MuiChip-icon": { mr: 0.5 },
  } as const;

  const Chips = () =>
    isXs ? (
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "1fr",
          columnGap: 0.5,
          rowGap: 0,
          width: "100%",
        }}
      >
        {present ? (
          <ChipYes label="Presente" sx={chipMobileSx} />
        ) : (
          <ChipNo label="Ausente" sx={chipMobileSx} />
        )}
      </Box>
    ) : (
      <Stack
        direction="row"
        spacing={0.75}
        flexWrap="wrap"
        justifyContent="flex-end"
      >
        {present ? <ChipYes label="Presente" /> : <ChipNo label="Ausente" />}
      </Stack>
    );

  const accent = isNew ? theme.palette.info.main : theme.palette.warning.main;
  const todayBr = formatDateBRLong(new Date());

  return (
    <Card
      sx={{
        borderRadius: 4,
        overflow: "hidden",
        boxShadow: "0 10px 26px rgba(0,0,0,.08)",
        borderLeft: `8px solid ${accent}`,
        bgcolor: alpha(accent, theme.palette.mode === "light" ? 0.06 : 0.12),
      }}
    >
      <Box
        sx={{
          px: { xs: 1.5, md: 2.25 },
          py: 1,
          bgcolor: alpha(accent, 0.12),
          borderBottom: "1px solid",
          borderColor: alpha(accent, 0.28),
        }}
      >
        {isXs ? (
          <Stack direction="row" spacing={1} alignItems="flex-start">
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: "50%",
                display: "grid",
                placeItems: "center",
                color: accent,
                bgcolor: alpha(accent, 0.22),
                flex: "0 0 auto",
                mt: 0.25,
              }}
            >
              {isNew ? (
                <AddCircleOutline fontSize="small" />
              ) : (
                <EditOutlined fontSize="small" />
              )}
            </Box>
            <Stack spacing={0.3} sx={{ minWidth: 0, flex: 1 }}>
              <Typography noWrap title={shelteredName} sx={titleSx}>
                {isNew ? "Criar pagela" : "Pagela da semana"}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {toLabelVisit(year, visit)}
              </Typography>
              <Chip
                size="small"
                color={isNew ? "info" : "warning"}
                icon={<EventAvailable sx={{ fontSize: 16 }} />}
                label={`Hoje: ${todayBr}`}
                sx={{
                  height: 22,
                  alignSelf: "flex-start",
                  "& .MuiChip-label": { px: 0.75, fontWeight: 700 },
                }}
              />
            </Stack>
          </Stack>
        ) : (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "auto 1fr auto",
              alignItems: "center",
              columnGap: 1.25,
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center">
              <Box
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  color: accent,
                  bgcolor: alpha(accent, 0.22),
                  flex: "0 0 auto",
                }}
              >
                {isNew ? (
                  <AddCircleOutline fontSize="small" />
                ) : (
                  <EditOutlined fontSize="small" />
                )}
              </Box>
              <Typography variant="caption" color="text.secondary" noWrap>
                {toLabelVisit(year, visit)}
              </Typography>
            </Stack>
            <Typography noWrap title={shelteredName} sx={titleSx}>
              {isNew
                ? "Criando novo registro de pagela"
                : "Editando registro de pagela"}
            </Typography>
            <Chip
              size="small"
              color={isNew ? "info" : "warning"}
              icon={<EventAvailable sx={{ fontSize: 16 }} />}
              label={`Hoje: ${todayBr}`}
              sx={{
                height: 24,
                justifySelf: "end",
                "& .MuiChip-label": { px: 0.75, fontWeight: 700 },
              }}
            />
          </Box>
        )}
      </Box>

      <CardContent sx={{ p: { xs: 1.5, md: 2.25 } }}>
        <Card
          variant="outlined"
          sx={{
            borderRadius: 3,
            boxShadow: "0 1px 0 rgba(0,0,0,.04)",
            "&:hover": { boxShadow: "0 6px 16px rgba(0,0,0,.06)" },
          }}
        >
          <CardContent sx={{ p: { xs: 1.5, md: 2.25 } }}>
            <Stack spacing={1.25}>
              {isXs ? (
                <>
                  <Stack spacing={0.5} sx={{ minWidth: 0 }}>
                    <Typography
                      variant="subtitle1"
                      noWrap
                      title={shelteredName}
                      sx={titleSx}
                    >
                      {shelteredName || "—"}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {toLabelVisit(year, visit)}
                    </Typography>
                    <Chips />
                  </Stack>

                  <Divider />

                  <Button
                    variant="contained"
                    onClick={() => onOpenForm?.(isNew ? "create" : "edit")}
                    startIcon={isNew ? <AddCircleOutline /> : <EditOutlined />}
                    sx={{ borderRadius: 2, fontWeight: 800 }}
                  >
                    {isNew ? "Criar pagela" : "Editar pagela"}
                  </Button>
                </>
              ) : (
                <>
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{ gap: 1, minWidth: 0 }}
                  >
                    <Typography variant="subtitle1" fontWeight={900} noWrap>
                      {shelteredName || "—"} • {toLabelVisit(year, visit)}
                    </Typography>
                    <Chips />
                  </Stack>

                  <Divider />

                  <FormControlLabel
                    control={
                      <Switch
                        checked={present}
                        onChange={(_, v) => setPresent(v)}
                      />
                    }
                    label={<Typography fontWeight={700}>Presença</Typography>}
                    labelPlacement="start"
                    sx={{ m: 0, justifyContent: "space-between" }}
                  />

                  <TextField
                    size="small"
                    label="Observações"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    multiline
                    minRows={2}
                    fullWidth
                  />

                  <Box textAlign="right" mt={0.5}>
                    <Button
                      variant="contained"
                      startIcon={<Save />}
                      onClick={handleSave}
                      sx={{ borderRadius: 2 }}
                    >
                      Salvar
                    </Button>
                  </Box>
                </>
              )}
            </Stack>
          </CardContent>
        </Card>
      </CardContent>
    </Card>
  );
}
