"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { deriveAddress, deriveHandle, randomSecretHex } from "@/lib/parano1d/identity";
import type { GuestIdentity } from "@/lib/parano1d/types";

type IdentityContextValue = {
  identity: GuestIdentity | null;
  ready: boolean;
  mintGuest: () => GuestIdentity;
  connectWallet: () => GuestIdentity;
};

const STORAGE_KEY = "proofrelay.identity";
const listeners = new Set<() => void>();
let cachedIdentity: GuestIdentity | null = null;

const IdentityContext = createContext<IdentityContextValue | null>(null);

function createIdentity(): GuestIdentity {
  const secretHex = randomSecretHex();
  const address = deriveAddress(secretHex);
  return {
    address,
    handle: deriveHandle(address),
    secretHex,
    createdAt: Date.now(),
  };
}

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readIdentity(): GuestIdentity | null {
  if (typeof window === "undefined") return null;
  if (cachedIdentity) return cachedIdentity;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      cachedIdentity = JSON.parse(raw) as GuestIdentity;
      return cachedIdentity;
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }
  cachedIdentity = createIdentity();
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedIdentity));
  return cachedIdentity;
}

function persist(next: GuestIdentity): GuestIdentity {
  cachedIdentity = next;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  emit();
  return next;
}

export function IdentityProvider({ children }: { children: ReactNode }) {
  const identity = useSyncExternalStore(subscribe, readIdentity, () => null);

  const mintGuest = useCallback(() => persist(createIdentity()), []);
  const connectWallet = useCallback(() => persist(createIdentity()), []);

  const value = useMemo(
    () => ({ identity, ready: identity !== null, mintGuest, connectWallet }),
    [identity, mintGuest, connectWallet],
  );

  return <IdentityContext.Provider value={value}>{children}</IdentityContext.Provider>;
}

export function useIdentity() {
  const value = useContext(IdentityContext);
  if (!value) {
    throw new Error("useIdentity must be used within IdentityProvider");
  }
  return value;
}
