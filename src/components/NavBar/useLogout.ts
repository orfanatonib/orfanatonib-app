import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { persistor } from '@/store/slices';

import { logout } from '@/store/slices/auth/authSlice';
import { requestServerLogout } from './logoutRequest';

/** Logout único das navegações (desktop, mobile e links): servidor → sessão local → home. */
export function useLogout(onDone?: () => void): () => Promise<void> {
  const dispatch = useDispatch();

  return useCallback(async () => {
    try {
      await requestServerLogout();
    } finally {
      dispatch(logout());
      try {
        onDone?.();
        await persistor.flush();
      } finally {
        // Descarta o documento autenticado e os caches em memória.
        window.location.replace('/');
      }
    }
  }, [dispatch, onDone]);
}
