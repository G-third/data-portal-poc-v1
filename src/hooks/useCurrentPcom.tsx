import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { findAccountById, listSwitchablePcoms } from "@/lib/data";
import type { ParentCompany } from "@/types";

const STORAGE_KEY = "nbir.currentPcomId";
const DEFAULT_PCOM_ID = "PCOM-00001";

interface CurrentPcomContextValue {
  pcom: ParentCompany;
  setPcomId: (id: string) => void;
  switchable: ParentCompany[];
}

const CurrentPcomContext = createContext<CurrentPcomContextValue | undefined>(
  undefined,
);

function resolvePcom(id: string): ParentCompany {
  const account = findAccountById(id);
  if (account?.recordType === "PCOM") return account;
  // Fallback. Should never hit in practice unless localStorage carries a stale id.
  const fallback = findAccountById(DEFAULT_PCOM_ID);
  if (fallback?.recordType === "PCOM") return fallback;
  // Last-ditch fallback if even the default is missing.
  return {
    recordType: "PCOM",
    pcom_id: DEFAULT_PCOM_ID,
    name: "Unknown",
    address: {
      street: "",
      suburb: "",
      state: "NSW",
      postcode: "0000",
      country: "Australia",
    },
    operationalStatus: "Operational",
  };
}

export function CurrentPcomProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [pcomId, setPcomIdState] = useState<string>(() => {
    if (typeof window === "undefined") return DEFAULT_PCOM_ID;
    return window.localStorage.getItem(STORAGE_KEY) || DEFAULT_PCOM_ID;
  });

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, pcomId);
  }, [pcomId]);

  const setPcomId = useCallback((id: string) => {
    setPcomIdState(id);
  }, []);

  const value: CurrentPcomContextValue = {
    pcom: resolvePcom(pcomId),
    setPcomId,
    switchable: listSwitchablePcoms(),
  };

  return (
    <CurrentPcomContext.Provider value={value}>
      {children}
    </CurrentPcomContext.Provider>
  );
}

export function useCurrentPcom(): CurrentPcomContextValue {
  const value = useContext(CurrentPcomContext);
  if (!value) {
    throw new Error("useCurrentPcom must be used within a CurrentPcomProvider");
  }
  return value;
}
