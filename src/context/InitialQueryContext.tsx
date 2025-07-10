"use client"
import { createContext, useContext, useState, ReactNode } from "react";

type InitialQueryContextType = {
  initialQuery: string;
  setInitialQuery: (q: string) => void;
};

const InitialQueryContext = createContext<InitialQueryContextType | undefined>(undefined);

export function InitialQueryProvider({ children }: { children: ReactNode }) {
  const [initialQuery, setInitialQuery] = useState("");
  return (
    <InitialQueryContext.Provider value={{ initialQuery, setInitialQuery }}>
      {children}
    </InitialQueryContext.Provider>
  );
}

export function useInitialQuery() {
  const ctx = useContext(InitialQueryContext);
  if (!ctx) throw new Error("useInitialQuery must be used within InitialQueryProvider");
  return ctx;
}