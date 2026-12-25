import React from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Grid,
  TextField,
  Alert,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from "@mui/material";
import CircularProgress from "@mui/material/CircularProgress";
import { CreateUserForm } from "../types";
import { UserRole } from "@/store/slices/auth/authSlice";
import { maskPhoneBR } from "@/utils/masks";
import { normalizeName } from "@/utils/textUtils";

type Props = {
  open: boolean;
  value: CreateUserForm | null;
  onChange: (v: CreateUserForm) => void;
  loading: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
};

const roleLabels: Record<UserRole, string> = {
  [UserRole.LEADER]: "Líder",
  [UserRole.MEMBER]: "Membro",
  [UserRole.ADMIN]: "Administrador",
};

export default function UserCreateDialog({
  open,
  value,
  onChange,
  loading,
  error,
  onCancel,
  onConfirm,
}: Props) {
  if (!value) return null;

  const roleOptions = [UserRole.LEADER, UserRole.MEMBER];

  return (
    <Dialog
      data-testid="user-create-dialog"
      open={open}
      onClose={onCancel}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>Criar Usuário</DialogTitle>
      <DialogContent dividers sx={{ p: { xs: 2, md: 3 } }}>
        {error && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
            data-testid="user-create-error"
          >
            {error}
          </Alert>
        )}

        <Grid container spacing={{ xs: 1.5, md: 2 }} sx={{ mt: 1 }}>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Nome"
              inputProps={{ "data-testid": "user-create-name" }}
              value={value.name}
              onChange={(e) => onChange({ ...value, name: e.target.value })}
              onBlur={() =>
                onChange({ ...value, name: normalizeName(value.name || "") })
              }
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="E-mail"
              inputProps={{ "data-testid": "user-create-email" }}
              value={value.email}
              onChange={(e) => onChange({ ...value, email: e.target.value })}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Senha"
              inputProps={{ "data-testid": "user-create-password" }}
              type="password"
              value={value.password}
              onChange={(e) => onChange({ ...value, password: e.target.value })}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Confirmar Senha"
              inputProps={{ "data-testid": "user-create-confirm-password" }}
              type="password"
              value={value.confirmPassword || ""}
              onChange={(e) =>
                onChange({ ...value, confirmPassword: e.target.value })
              }
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <FormControl fullWidth>
              <InputLabel>Papel</InputLabel>
              <Select
                label="Papel"
                SelectDisplayProps={
                  {
                    "data-testid": "user-create-role",
                  } as React.HTMLAttributes<HTMLDivElement>
                }
                value={value.role ?? UserRole.MEMBER}
                onChange={(e) =>
                  onChange({ ...value, role: e.target.value as UserRole })
                }
              >
                {roleOptions.map((role) => (
                  <MenuItem
                    key={role}
                    value={role}
                    data-testid={`user-create-role-option-${role}`}
                  >
                    {roleLabels[role]}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Telefone"
              inputProps={{ "data-testid": "user-create-phone" }}
              inputMode="numeric"
              value={maskPhoneBR(value.phone || "")}
              onChange={(e) =>
                onChange({ ...value, phone: maskPhoneBR(e.target.value) })
              }
              placeholder="(DD) 9XXXX-XXXX"
            />
          </Grid>
        </Grid>

        {loading && (
          <Box textAlign="center" my={2}>
            <CircularProgress size={24} />
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button
          onClick={onCancel}
          sx={{ color: "text.secondary" }}
          data-testid="user-create-cancel"
        >
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={onConfirm}
          disabled={loading}
          data-testid="user-create-submit"
        >
          Criar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
