import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";

import { selectFeatureFlagsLastFetched } from "@/store/selectors/featureFlagsSelectors";
import type { AppDispatch } from "@/store/slices";
import { fetchFeatureFlags } from "@/store/slices/feature-flags/featureFlagsSlice";

import { FEATURE_FLAGS_FOCUS_REFETCH_MIN_MS } from "../constants";
import { shouldRefetchFlags } from "../utils/refetchPolicy";

/**
 * Atualiza também abas continuamente visíveis quando outra sessão altera o público.
 */
export function useRefetchFlagsOnFocus(): void {
  const dispatch = useDispatch<AppDispatch>();
  const lastFetched = useSelector(selectFeatureFlagsLastFetched);
  const pending = useRef(false);

  useEffect(() => {
    const refetch = () => {
      if (
        !pending.current &&
        shouldRefetchFlags({
          visible: document.visibilityState === "visible",
          lastFetched,
          now: Date.now(),
          minIntervalMs: FEATURE_FLAGS_FOCUS_REFETCH_MIN_MS,
        })
      ) {
        pending.current = true;
        void dispatch(fetchFeatureFlags({ silent: true })).finally(() => {
          pending.current = false;
        });
      }
    };
    const timer = window.setInterval(
      refetch,
      FEATURE_FLAGS_FOCUS_REFETCH_MIN_MS,
    );
    document.addEventListener("visibilitychange", refetch);
    window.addEventListener("focus", refetch);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refetch);
      window.removeEventListener("focus", refetch);
    };
  }, [dispatch, lastFetched]);
}
