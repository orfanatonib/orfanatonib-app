import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import apiAxios from '@/config/axiosConfig';
import { API_ERROR_MESSAGES } from '@/constants/errors';
import { DEFAULT_FEATURE_FLAGS_MAP } from '@/features/feature-flags/constants';
import type { FeatureFlagsMap } from '@/features/feature-flags/types';
import { extractErrorMessage } from '@/utils/errors/analyze';

interface FeatureFlagsState {
  flags: FeatureFlagsMap;
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
  /** Última requisição disparada: respostas de requisições antigas são ignoradas. */
  activeRequestId: string | null;
  /** `true` depois de uma resposta REAL do servidor (o que vem de `DEFAULT_FEATURE_FLAGS_MAP` não conta). */
  loadedFromServer: boolean;
}

const initialState: FeatureFlagsState = {
  flags: DEFAULT_FEATURE_FLAGS_MAP,
  loading: false,
  error: null,
  lastFetched: null,
  activeRequestId: null,
  loadedFromServer: false,
};

/** `silent`: releitura em segundo plano (foco da aba) — não acende `loading`, então nenhuma rota vira spinner. */
export interface FetchFeatureFlagsArg {
  silent?: boolean;
}

export const fetchFeatureFlags = createAsyncThunk<
  FeatureFlagsMap,
  FetchFeatureFlagsArg | void,
  { rejectValue: string }
>('featureFlags/fetchFeatureFlags', async (arg, { rejectWithValue }) => {
  try {
    const response = await apiAxios.get<FeatureFlagsMap>('/feature-flags/map', {
      skipGlobalError: arg?.silent,
    });
    return { ...DEFAULT_FEATURE_FLAGS_MAP, ...response.data };
  } catch (error: unknown) {
    return rejectWithValue(
      extractErrorMessage(error) || API_ERROR_MESSAGES.FETCH_FEATURE_FLAGS,
    );
  }
});

const featureFlagsSlice = createSlice({
  name: 'featureFlags',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    resetFeatureFlags: (state) => {
      state.flags = DEFAULT_FEATURE_FLAGS_MAP;
      state.error = null;
      state.lastFetched = null;
      state.loadedFromServer = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFeatureFlags.pending, (state, action) => {
        state.activeRequestId = action.meta.requestId;
        if (!action.meta.arg?.silent) state.loading = true;
        state.error = null;
      })
      .addCase(
        fetchFeatureFlags.fulfilled,
        (state, action) => {
          // Sessão trocada no meio da chamada: a resposta antiga (de outro
          // perfil) não pode sobrescrever a nova.
          if (action.meta.requestId !== state.activeRequestId) return;
          state.loading = false;
          const next = action.payload;
          const keys = Object.keys(next);
          if (
            keys.length !== Object.keys(state.flags).length ||
            keys.some((key) => state.flags[key] !== next[key])
          ) {
            state.flags = next;
          }
          state.error = null;
          state.lastFetched = Date.now();
          state.loadedFromServer = true;
        },
      )
      .addCase(fetchFeatureFlags.rejected, (state, action) => {
        if (action.meta.requestId !== state.activeRequestId) return;
        state.loading = false;
        // Falha de rede: mantém o que o servidor disse por último (não religa o que o admin desligou).
        // Sem resposta anterior, vale o padrão do catálogo — a API continua sendo a autoridade (403).
        if (!state.loadedFromServer) state.flags = DEFAULT_FEATURE_FLAGS_MAP;
        state.error = action.payload ?? API_ERROR_MESSAGES.FETCH_FEATURE_FLAGS;
        state.lastFetched = Date.now();
      });
  },
});

export const { clearError, resetFeatureFlags } = featureFlagsSlice.actions;
export default featureFlagsSlice.reducer;
