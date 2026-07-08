"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export interface SentinelUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface AuthStatusPayload {
  available: boolean;
  configured: boolean;
  connected: boolean;
  tablesReady: boolean;
  source: string | null;
  reason?: string;
}

interface AuthContextValue {
  user: SentinelUser | null;
  isLoading: boolean;
  authAvailable: boolean;
  authConnected: boolean;
  authStatusLoading: boolean;
  refresh: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEFAULT_AUTH_STATUS: AuthStatusPayload = {
  available: true,
  configured: true,
  connected: true,
  tablesReady: true,
  source: null,
};

async function fetchMe(): Promise<SentinelUser | null> {
  const res = await fetch("/api/auth/me", { cache: "no-store" });
  if (!res.ok) return null;
  const data = await res.json();
  return data.user;
}

async function fetchAuthStatus(): Promise<AuthStatusPayload> {
  try {
    const res = await fetch("/api/auth/status", { cache: "no-store" });
    if (!res.ok) return DEFAULT_AUTH_STATUS;
    return (await res.json()) as AuthStatusPayload;
  } catch {
    return DEFAULT_AUTH_STATUS;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const meQuery = useQuery({ queryKey: ["auth", "me"], queryFn: fetchMe });
  const statusQuery = useQuery({ queryKey: ["auth", "status"], queryFn: fetchAuthStatus, staleTime: 60_000 });

  const status = statusQuery.data;

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    queryClient.invalidateQueries();
  };

  return (
    <AuthContext.Provider
      value={{
        user: meQuery.data ?? null,
        isLoading: meQuery.isLoading,
        authAvailable: status?.available ?? true,
        authConnected: status?.connected ?? true,
        authStatusLoading: statusQuery.isLoading,
        refresh: () => {
          void meQuery.refetch();
          void statusQuery.refetch();
        },
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
