"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type PersistentStorageType = "local" | "session";

export interface UsePersistentFormOptions<T> {
  key?: string;
  initialData: T;
  initialStep?: number;
  minStep?: number;
  maxStep?: number;
  ttlMs?: number;
  debounceMs?: number;
  storage?: PersistentStorageType;
}

interface StoredDraft<T> {
  step: number;
  data: T;
  savedAt: number;
}

const DEFAULT_KEY = "fas-2026-pendaftaran";
const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000; // 24 jam
const DEFAULT_DEBOUNCE_MS = 300;

function getStorage(type: PersistentStorageType): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return type === "session" ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

export function usePersistentForm<T>({
  key = DEFAULT_KEY,
  initialData,
  initialStep = 1,
  minStep = 1,
  maxStep,
  ttlMs = DEFAULT_TTL_MS,
  debounceMs = DEFAULT_DEBOUNCE_MS,
  storage = "local",
}: UsePersistentFormOptions<T>) {
  const [data, setData] = useState<T>(initialData);
  const [step, setStep] = useState<number>(initialStep);
  const [hydrated, setHydrated] = useState<boolean>(false);

  const initialDataRef = useRef<T>(initialData);
  const initialStepRef = useRef<number>(initialStep);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipNextSaveRef = useRef<boolean>(false);

  useEffect(() => {
    initialDataRef.current = initialData;
  }, [initialData]);

  useEffect(() => {
    initialStepRef.current = initialStep;
  }, [initialStep]);

  // Pulihkan draft hanya setelah mount di client untuk menghindari hydration mismatch.
  useEffect(() => {
    const store = getStorage(storage);

    if (store) {
      try {
        const raw = store.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<StoredDraft<T>>;
          const isValidObject =
            parsed !== null && typeof parsed === "object";
          const isFresh =
            typeof parsed.savedAt === "number" &&
            Date.now() - parsed.savedAt <= ttlMs;

          if (
            isValidObject &&
            isFresh &&
            parsed.data !== undefined &&
            parsed.data !== null &&
            typeof parsed.data === "object"
          ) {
            skipNextSaveRef.current = true;
            setData({
              ...initialDataRef.current,
              ...parsed.data,
            });

            if (typeof parsed.step === "number" && Number.isFinite(parsed.step)) {
              const clampedStep =
                maxStep !== undefined
                  ? Math.min(maxStep, Math.max(minStep, parsed.step))
                  : Math.max(minStep, parsed.step);
              setStep(clampedStep);
            }
          } else {
            store.removeItem(key);
          }
        }
      } catch {
        try {
          store.removeItem(key);
        } catch {
          // Abaikan error storage (mis. private mode atau diblokir)
        }
      }
    }

    setHydrated(true);
  }, [key, storage, ttlMs, minStep, maxStep]);

  // Autosave dengan debounce setelah hydrated === true.
  useEffect(() => {
    if (!hydrated) return;

    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      const store = getStorage(storage);
      if (!store) return;

      try {
        const payload: StoredDraft<T> = {
          step,
          data,
          savedAt: Date.now(),
        };
        store.setItem(key, JSON.stringify(payload));
      } catch {
        // Abaikan error storage penuh / mode privat / diblokir
      }
    }, debounceMs);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [data, step, hydrated, key, storage, debounceMs]);

  const updateField = useCallback(
    <K extends keyof T>(field: K, value: T[K] | ((prev: T[K]) => T[K])) => {
      setData((prev) => {
        const nextValue =
          typeof value === "function"
            ? (value as (prev: T[K]) => T[K])(prev[field])
            : value;
        return {
          ...prev,
          [field]: nextValue,
        };
      });
    },
    [],
  );

  const next = useCallback(() => {
    setStep((prev) =>
      maxStep !== undefined ? Math.min(maxStep, prev + 1) : prev + 1,
    );
  }, [maxStep]);

  const back = useCallback(() => {
    setStep((prev) => Math.max(minStep, prev - 1));
  }, [minStep]);

  const clearDraft = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    skipNextSaveRef.current = true;

    const store = getStorage(storage);
    if (store) {
      try {
        store.removeItem(key);
      } catch {
        // Abaikan error storage
      }
    }

    setData(initialDataRef.current);
    setStep(initialStepRef.current);
  }, [key, storage]);

  return {
    data,
    updateField,
    step,
    next,
    back,
    hydrated,
    clearDraft,
  };
}
