import { Paper, Typography, Button, Stack } from "@mui/material";
import InboxOutlined from "@mui/icons-material/InboxOutlined";
import { sourceIcons } from "../sourceIcons";
import { SOURCE_LABELS_BY_ROLE } from "../constants";
import type { NotificationsFilterBarProps } from "../types";
export function NotificationSources({
  role,
  query,
  sources,
  change,
}: NotificationsFilterBarProps) {
  return (
    <Paper
      variant="outlined"
      data-testid="notifications-sources"
      sx={{ p: 1.5 }}
    >
      <Typography
        sx={{
          mx: 1.5,
          mb: 1,
          mt: 0.75,
          fontSize: 12,
          fontWeight: 700,
          color: "#69736e",
          letterSpacing: 1.3,
        }}
      >
        ORIGEM
      </Typography>
      <Stack
        direction={{ xs: "row", md: "column" }}
        gap={0.25}
        sx={{ overflowX: "auto" }}
      >
        {[undefined, ...sources].map((s) => {
          const active = s === query.source;
          const Icon = s ? sourceIcons[s].Icon : InboxOutlined;
          return (
            <Button
              key={s ?? "all"}
              data-testid={
                "notifications-source-" +
                (s ?? "all").toLowerCase().replaceAll("_", "-")
              }
              aria-pressed={active}
              onClick={() => change("source", s ?? "")}
              startIcon={<Icon />}
              sx={{
                justifyContent: "flex-start",
                whiteSpace: "nowrap",
                flexShrink: 0,
                px: 1.75,
                color: active ? "#242214" : "#505957",
                fontWeight: active ? 700 : 500,
                bgcolor: active ? "#fff1ad" : "transparent",
                "&:hover": { bgcolor: active ? "#ffec8a" : "#f3f5f4" },
                "& .MuiButton-startIcon": { mr: 1.5 },
              }}
            >
              {s ? SOURCE_LABELS_BY_ROLE[role][s] : "Todas as origens"}
            </Button>
          );
        })}
      </Stack>
    </Paper>
  );
}
