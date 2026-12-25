import * as React from "react";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import CircularProgress from "@mui/material/CircularProgress";
import FormHelperText from "@mui/material/FormHelperText";
import { apiFetchSheltersList } from "@/features/shelters/api";
import { getApiErrorMessage } from "@/utils/apiErrorMessage";

export type SimpleShelterResponseDto = {
  id: string;
  name: string;
  leader: boolean;
};

type Props = {
  value: string | null;
  onChange: (
    id: string | null,
    option?: SimpleShelterResponseDto | null,
  ) => void;
  label?: string;
  placeholder?: string;
  helperText?: string;
  showSelectedName?: boolean;
  errorText?: string;
  disabled?: boolean;
  required?: boolean;
  fullWidth?: boolean;
  size?: "small" | "medium";
  fetchOnMount?: boolean;
};

export default function ShelterAutocomplete({
  value,
  onChange,
  label = "Abrigo",
  placeholder = "Digite para filtrar…",
  helperText,
  showSelectedName = false,
  errorText,
  disabled,
  required,
  fullWidth = true,
  size = "small",
  fetchOnMount = false,
}: Props) {
  const [options, setOptions] = React.useState<SimpleShelterResponseDto[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string>("");

  const selected = options.find((o) => o.id === value) || null;

  const load = React.useCallback(async () => {
    if (loading || options.length > 0) return;
    setLoading(true);
    setLoadError("");
    try {
      const items = await apiFetchSheltersList();
      const safe: SimpleShelterResponseDto[] = Array.isArray(items)
        ? items.map((item) => ({
            id: item.id,
            name: item.name,
            leader: item.leader,
          }))
        : [];
      setOptions(safe);

      if (safe.length === 1 && !value) {
        onChange(safe[0].id, safe[0]);
      }
    } catch (e: unknown) {
      setLoadError(getApiErrorMessage(e, "Falha ao carregar shelters"));
    } finally {
      setLoading(false);
    }
  }, [loading, options.length, onChange, value]);

  React.useEffect(() => {
    if (fetchOnMount) load();
  }, [fetchOnMount, load]);

  return (
    <>
      <Autocomplete
        options={options}
        value={selected}
        disabled={disabled}
        loading={loading}
        onOpen={load}
        onChange={(_, opt) => onChange(opt ? opt.id : null, opt ?? null)}
        isOptionEqualToValue={(o, v) => o.id === v.id}
        getOptionLabel={(o) => o?.name ?? ""}
        clearOnEscape
        disableClearable={false}
        fullWidth={fullWidth}
        renderInput={(params) => (
          <TextField
            {...params}
            label={label}
            required={required}
            size={size}
            placeholder={placeholder}
            error={!!errorText}
            helperText={errorText}
            InputProps={{
              ...params.InputProps,
              endAdornment: (
                <>
                  {loading ? (
                    <CircularProgress color="inherit" size={18} />
                  ) : null}
                  {params.InputProps.endAdornment}
                </>
              ),
            }}
          />
        )}
      />
      {showSelectedName && selected && !loadError && (
        <FormHelperText sx={{ overflowWrap: "anywhere" }}>
          {selected.name}
        </FormHelperText>
      )}
      {(helperText || loadError) && (
        <FormHelperText error={!!loadError}>
          {loadError ? loadError : helperText}
        </FormHelperText>
      )}
    </>
  );
}
