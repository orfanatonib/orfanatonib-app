import type { NotificationsBulkBarProps } from "../types";
import { Stack, Button, Checkbox, FormControlLabel } from "@mui/material";

export function NotificationsBulkBar({
  total,
  page,
  limit,
  ids,
  selected,
  select,
  actions,
}: NotificationsBulkBarProps) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      flexWrap="wrap"
      data-testid="notifications-bulk"
      sx={{
        px: 1,
        py: 0.25,
        color: "#59655f",
        fontSize: 13,
        "& .MuiFormControlLabel-root": { m: 0, mr: 1 },
        "& .MuiFormControlLabel-label": { fontSize: 13.5, ml: 1 },
        "& .MuiButton-root:not(.MuiButton-colorError)": { color: "#365148" },
      }}
    >
      <FormControlLabel
        label={
          selected.length
            ? selected.length + " selecionadas"
            : "Selecionar página"
        }
        control={
          <Checkbox
            data-testid="notifications-select-page"
            checked={selected.length === ids.length}
            indeterminate={!!selected.length && selected.length < ids.length}
            onChange={(_, checked) => select(checked ? ids : [])}
          />
        }
      />
      {!selected.length && (
        <span style={{ marginLeft: "auto", paddingRight: 14 }}>
          {(page - 1) * limit + 1}–{Math.min(page * limit, total)} de{" "}
          {total.toLocaleString("pt-BR")}
        </span>
      )}
      {!!selected.length && (
        <>
          <Button
            disabled={actions.busy}
            data-testid="notifications-bulk-read"
            onClick={() => actions.status(selected, true)}
          >
            Marcar como lidas
          </Button>
          <Button
            disabled={actions.busy}
            data-testid="notifications-bulk-unread"
            onClick={() => actions.status(selected, false)}
          >
            Marcar como não lidas
          </Button>
          <Button
            disabled={actions.busy}
            data-testid="notifications-bulk-delete"
            color="error"
            onClick={() => actions.remove(selected)}
          >
            Excluir selecionadas ({selected.length})
          </Button>
        </>
      )}
    </Stack>
  );
}
