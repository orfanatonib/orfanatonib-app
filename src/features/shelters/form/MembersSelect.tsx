import type { SelectChangeEvent } from "@mui/material/Select";
import React, { useMemo, useState, useCallback } from "react";
import {
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  ListItemText,
  Typography,
  ListSubheader,
  Box,
  TextField,
  Button,
  Chip,
  Stack,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { MemberOption } from "../types";

type Props = {
  value: string[];
  options: MemberOption[];
  onChange: (ids: string[]) => void;
  name?: string;
};

function normalize(s?: string | null) {
  return (s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export default function MembersSelect({
  value,
  options,
  onChange,
  name = "Selecionar membros",
}: Props) {
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down("sm"));

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const fingerprint = useMemo(
    () =>
      (options ?? [])
        .map((o) => `${o.memberProfileId}:${o.vinculado ? 1 : 0}`)
        .join("|"),
    [options],
  );

  const safeValue = useMemo(
    () =>
      Array.from(
        new Set(
          (value ?? []).filter(
            (v): v is string => typeof v === "string" && v.trim() !== "",
          ),
        ),
      ),
    [value],
  );

  const baseVisible = useMemo(
    () =>
      (options ?? []).filter((opt) => {
        if (!opt.vinculado) return true;

        return safeValue.includes(opt.memberProfileId);
      }),
    [fingerprint, safeValue],
  );

  const q = normalize(query);
  const visibleOptions = useMemo(() => {
    if (!q) return baseVisible;
    return baseVisible.filter((opt) => {
      const n = normalize(opt.name);
      const id = normalize(opt.memberProfileId);
      return n.includes(q) || id.includes(q);
    });
  }, [baseVisible, q]);

  const selectedSet = useMemo(() => new Set(safeValue), [safeValue]);
  const isDisabled = (opt: MemberOption) =>
    !!opt.vinculado && !selectedSet.has(opt.memberProfileId);

  const handleChange = useCallback(
    (e: SelectChangeEvent<string[]>) => {
      const raw =
        typeof e.target.value === "string"
          ? e.target.value.split(",")
          : e.target.value;
      const cleaned = Array.from(
        new Set(
          raw.filter(
            (v): v is string => typeof v === "string" && v.trim() !== "",
          ),
        ),
      );
      onChange(cleaned);
    },
    [onChange],
  );

  const selectVisible = useCallback(() => {
    const next = new Set(safeValue);
    for (const o of visibleOptions) {
      if (!isDisabled(o)) next.add(o.memberProfileId);
    }
    onChange(Array.from(next));
  }, [safeValue, visibleOptions, onChange]);

  const clearVisible = useCallback(() => {
    const toRemove = new Set(visibleOptions.map((o) => o.memberProfileId));
    const next = safeValue.filter((id) => !toRemove.has(id));
    onChange(next);
  }, [safeValue, visibleOptions, onChange]);

  const stopPropagation = (e: React.KeyboardEvent | React.MouseEvent) => {
    e.stopPropagation();
  };

  const renderSelected = useCallback(
    (selected: string[]) => {
      if (isXs) {
        const total = selected.length;
        if (total === 0) return "Nenhum membro";
        if (total <= 2) {
          const names = selected
            .map((id) => {
              const found = options.find((t) => t.memberProfileId === id);
              return found?.name ?? id;
            })
            .join(", ");
          return names;
        }
        return `${total} selecionados`;
      }
      return (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
          {selected.map((id) => {
            const found = options.find((t) => t.memberProfileId === id);
            const name = found?.name ?? id;
            return (
              <Chip
                key={id}
                size="small"
                label={name}
                sx={{ maxWidth: 180 }}
                title={name}
              />
            );
          })}
        </Box>
      );
    },
    [isXs, options],
  );

  const menuWidth = isXs ? "96vw" : 560;
  const menuMaxHeight = isXs ? "75vh" : 480;

  const actionsDirection = isXs ? "column" : "row";
  const actionsButtonProps = isXs
    ? { fullWidth: true, size: "medium" as const }
    : { size: "small" as const };

  return (
    <FormControl fullWidth>
      <InputLabel>{name}</InputLabel>
      <Select
        multiple
        label={name}
        open={open}
        onOpen={() => setOpen(true)}
        onClose={() => setOpen(false)}
        value={safeValue}
        onChange={handleChange}
        renderValue={(selected) => renderSelected(selected as string[])}
        MenuProps={{
          PaperProps: { sx: { width: menuWidth, maxHeight: menuMaxHeight } },
          MenuListProps: { dense: true },
        }}
      >
        <ListSubheader
          disableSticky
          sx={{
            position: "sticky",
            top: 0,
            bgcolor: "background.paper",
            zIndex: 1,
            borderBottom: "1px solid",
            borderColor: "divider",
            py: 1,
          }}
          onKeyDown={stopPropagation}
          onClick={stopPropagation}
        >
          <Box sx={{ px: 2, pb: 1 }}>
            <TextField
              autoFocus
              fullWidth
              size="small"
              placeholder="Buscar por nome ou ID..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={stopPropagation}
              inputProps={{ "aria-label": "Buscar membro" }}
            />
          </Box>

          <Stack
            direction={isXs ? "column" : "row"}
            spacing={1}
            alignItems={isXs ? "flex-start" : "center"}
            justifyContent="space-between"
            sx={{ px: 1.5, pb: 0.5 }}
          >
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ px: isXs ? 0.5 : 0 }}
            >
              {visibleOptions.length} resultado(s)
            </Typography>

            <Stack
              direction={actionsDirection}
              spacing={1}
              alignItems="stretch"
              sx={{ width: isXs ? "100%" : "auto" }}
            >
              <Button {...actionsButtonProps} onClick={selectVisible}>
                Selecionar visíveis
              </Button>
              <Button
                {...actionsButtonProps}
                color="secondary"
                onClick={clearVisible}
              >
                Limpar visíveis
              </Button>
              <Button
                {...actionsButtonProps}
                variant="outlined"
                onClick={() => setOpen(false)}
              >
                OK
              </Button>
            </Stack>
          </Stack>
        </ListSubheader>

        {visibleOptions.length === 0 && (
          <MenuItem disabled dense>
            <ListItemText
              primary="Nenhum resultado para a busca."
              primaryTypographyProps={{
                variant: "body2",
                color: "text.secondary",
              }}
            />
          </MenuItem>
        )}

        {visibleOptions.map((t) => {
          const isSelected = selectedSet.has(t.memberProfileId);
          const disabled = isDisabled(t);
          return (
            <MenuItem
              key={t.memberProfileId}
              value={t.memberProfileId}
              disabled={disabled}
              dense
            >
              <Checkbox checked={isSelected} />
              <ListItemText
                primaryTypographyProps={{ noWrap: true }}
                primary={t.name}
                secondary={t.vinculado && !isSelected ? "vinculado" : undefined}
                secondaryTypographyProps={{ color: "text.secondary" }}
              />
            </MenuItem>
          );
        })}
      </Select>
    </FormControl>
  );
}
