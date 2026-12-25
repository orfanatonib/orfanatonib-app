import { Button, Stack, Typography, Box } from "@mui/material";
import NotificationsOutlined from "@mui/icons-material/NotificationsOutlined";
import DoneAll from "@mui/icons-material/DoneAll";
import DeleteSweepOutlined from "@mui/icons-material/DeleteSweepOutlined";
import type { NotificationsHeaderProps } from "../types";

export function NotificationsHeader({
  summary,
  read,
  clear,
  busy,
}: NotificationsHeaderProps) {
  const unread = summary?.unreadCount;
  return (
    <Stack
      direction={{ xs: "column", md: "row" }}
      gap={2}
      alignItems={{ md: "center" }}
      justifyContent="space-between"
      data-testid="notifications-header"
    >
      <Stack direction="row" alignItems="center" spacing={2}>
        <Box
          sx={{
            display: "grid",
            placeItems: "center",
            width: 54,
            height: 54,
            borderRadius: "16px",
            bgcolor: "#ffdf41",
            color: "#171811",
          }}
        >
          <NotificationsOutlined sx={{ fontSize: 31 }} />
        </Box>
        <Box>
          <Typography
            component="h1"
            sx={{
              fontSize: { xs: 26, md: 32 },
              lineHeight: 1.2,
              fontWeight: 750,
              letterSpacing: "-.035em",
            }}
          >
            Notificações
          </Typography>
          <Typography sx={{ color: "#606871", mt: 0.4, fontSize: 14 }}>
            {summary
              ? `${unread?.toLocaleString("pt-BR")} ${unread === 1 ? "não lida" : "não lidas"} de ${summary.total.toLocaleString("pt-BR")} ${summary.total === 1 ? "notificação" : "notificações"}`
              : "Carregando notificações…"}
          </Typography>
        </Box>
      </Stack>
      <Stack direction="row" gap={1} flexWrap="wrap">
        <Button
          data-testid="notifications-read-all"
          startIcon={<DoneAll />}
          variant="contained"
          disableElevation
          sx={{
            bgcolor: "#202522",
            color: "white",
            "&:hover": { bgcolor: "#353d38" },
            "& .MuiSvgIcon-root": { color: "#ffe05a" },
          }}
          disabled={busy || !unread}
          onClick={read}
        >
          Marcar todas como lidas
        </Button>
        <Button
          data-testid="notifications-clear-read"
          startIcon={<DeleteSweepOutlined />}
          variant="outlined"
          sx={{
            bgcolor: "white",
            color: "#444c51",
            borderColor: "#d7dddb",
            "&:hover": { color: "error.dark", borderColor: "error.light" },
          }}
          disabled={busy || !summary || summary.total === unread}
          onClick={clear}
        >
          Limpar lidas
        </Button>
      </Stack>
    </Stack>
  );
}
