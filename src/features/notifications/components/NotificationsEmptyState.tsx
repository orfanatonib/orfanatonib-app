import { Stack, Typography } from '@mui/material';
import DraftsOutlined from '@mui/icons-material/DraftsOutlined';
export function NotificationsEmptyState() {
  return (
    <Stack
      data-testid="notifications-center-empty"
      alignItems="center"
      sx={{ py: 10, px: 3, textAlign: 'center' }}
      spacing={1.5}
    >
      <DraftsOutlined sx={{ fontSize: 44, color: '#72847a' }} />
      <Typography fontWeight={600}>Nenhuma notificação encontrada.</Typography>
      <Typography color="text.secondary" variant="body2">
        Confira as outras abas ou ajuste os filtros.
      </Typography>
    </Stack>
  );
}
