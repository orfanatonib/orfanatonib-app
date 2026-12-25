import { Stack, TextField, Tabs, Tab, InputAdornment } from "@mui/material";
import Search from "@mui/icons-material/Search";
import { useEffect, useState } from "react";
import { STATUS_LABELS, SEARCH_DELAY_MS } from "../constants";
import { InboxStatusFilter, type NotificationsFilterBarProps } from "../types";

export function NotificationsFilterBar({
  query,
  change,
}: Pick<NotificationsFilterBarProps, "query" | "change">) {
  const [text, setText] = useState(query.search ?? "");
  useEffect(() => setText(query.search ?? ""), [query.search]);
  useEffect(() => {
    if (text.trim() === (query.search ?? "")) return;
    const timer = setTimeout(() => change("q", text.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, query.search, change]);
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      alignItems={{ sm: "center" }}
      justifyContent="space-between"
      data-testid="notifications-filters"
      sx={{
        px: 2,
        gap: 1,
        pb: { xs: 1.5, sm: 0 },
        borderBottom: "1px solid #e5e8e6",
      }}
    >
      <Tabs
        value={query.status}
        onChange={(_, v: InboxStatusFilter) =>
          change("status", v.toUpperCase())
        }
        aria-label="Leitura"
        sx={{
          "& .MuiTabs-indicator": {
            height: 3,
            bgcolor: "#efc000",
            borderRadius: 4,
          },
          "& .MuiTab-root": {
            minWidth: 74,
            minHeight: { sm: 68 },
            textTransform: "none",
            fontSize: 15,
            fontWeight: 600,
            color: "#68716f",
          },
          "& .Mui-selected": { color: "#1b2320 !important" },
        }}
      >
        {[
          InboxStatusFilter.ALL,
          InboxStatusFilter.UNREAD,
          InboxStatusFilter.READ,
        ].map((v) => (
          <Tab
            key={v}
            value={v}
            label={STATUS_LABELS[v]}
            data-testid={"notifications-status-" + v.toLowerCase()}
          />
        ))}
      </Tabs>
      <TextField
        size="small"
        placeholder="Buscar notificações"
        value={text}
        onChange={(e) => setText(e.target.value)}
        sx={{
          width: { sm: "40%", lg: 310 },
          "& .MuiOutlinedInput-root": {
            height: 44,
            bgcolor: "#f7f9f8",
            fontSize: 14,
            borderRadius: "10px",
          },
          "& fieldset": { borderColor: "#dde3df" },
        }}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Search fontSize="small" />
              </InputAdornment>
            ),
          },
          htmlInput: {
            "aria-label": "Buscar notificações",
            maxLength: 100,
            "data-testid": "notifications-search",
          },
        }}
      />
    </Stack>
  );
}
