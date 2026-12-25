"use client";

import { LoginPayload, RegisterPayload, User } from "./types";
import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import { AUTH_CHANGE_EVENT, tokenStorage } from "./token-storage";
import { authApi } from "./api";

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const emptySubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

const login = async (payload: LoginPayload) => {
  await authApi.login(payload);
};

const register = async (payload: RegisterPayload) => {
  await authApi.register(payload);
};

const logout = () => {
  authApi.logout();
};

function subscribeAuthStore(callback: () => void) {
  window.addEventListener(AUTH_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(AUTH_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const user = useSyncExternalStore(
    subscribeAuthStore,
    () => tokenStorage.getCachedUserSnapshot(),
    () => null,
  );

  const isLoading = useSyncExternalStore(
    emptySubscribe,
    () => false,
    () => true,
  );

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      isAuthenticated: !!user,
      isLoading,
      login,
      register,
      logout,
    }),
    [user, isLoading],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    getClientHydrated,
    getServerHydrated,
  );

  return useMemo<AuthContextType>(() => {
    if (isHydrated) return context;
    return {
      user: null,
      isAuthenticated: false,
      isLoading: true,
      login: context.login,
      register: context.register,
      logout: context.logout,
    };
  }, [isHydrated, context]);
}
