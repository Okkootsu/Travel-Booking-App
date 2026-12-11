import { AuthResponse, User } from "./types";

const ACCESS_TOKEN_KEY = "travelapp_token";
const REFRESH_TOKEN_KEY = "travelapp_refresh_token";
const USER_KEY = "travelapp_user";
export const AUTH_CHANGE_EVENT = "voyago-auth-change";

let cachedUserKey: string | null = null;
let cachedUserValue: User | null = null;

function notifyAuthChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }
}

function setCookie(name: string, value: string, days = 7) {
  if (typeof document === "undefined") return;

  const expires = new Date(Date.now() + days * 864e5).toUTCString();

  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; expires=${expires}; SameSite=Lax`;
}

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;

  const cookies = document.cookie.split("; ");

  for (const cookie of cookies) {
    const eqIndex = cookie.indexOf("=");
    if (eqIndex === -1) continue;
    const key = cookie.slice(0, eqIndex);
    const val = cookie.slice(eqIndex + 1);

    if (key === name) {
      return decodeURIComponent(val);
    }
  }

  return null;
}

function deleteCookie(name: string) {
  if (typeof document === "undefined") return;

  document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
}

export const tokenStorage = {
  setAuthSession: (auth: AuthResponse) => {
    if (typeof window === "undefined") return;

    localStorage.setItem(ACCESS_TOKEN_KEY, auth.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, auth.refreshToken);

    const user: User = {
      id: auth.userId,
      email: auth.email,
      role: auth.role,
    };
    const userJson = JSON.stringify(user);

    localStorage.setItem(USER_KEY, userJson);

    setCookie(ACCESS_TOKEN_KEY, auth.accessToken, 7);
    setCookie(REFRESH_TOKEN_KEY, auth.refreshToken, 7);
    setCookie(USER_KEY, userJson, 7);

    cachedUserKey = `${auth.accessToken}::${userJson}`;
    cachedUserValue = user;
    notifyAuthChange();
  },

  getAccessToken: (): string | null => {
    if (typeof window === "undefined") return null;

    return (
      localStorage.getItem(ACCESS_TOKEN_KEY) || getCookie(ACCESS_TOKEN_KEY)
    );
  },

  getRefreshToken: (): string | null => {
    if (typeof window === "undefined") return null;

    return (
      localStorage.getItem(REFRESH_TOKEN_KEY) || getCookie(REFRESH_TOKEN_KEY)
    );
  },

  getUser: (): User | null => {
    if (typeof window === "undefined") return null;

    const userStr = localStorage.getItem(USER_KEY) || getCookie(USER_KEY);
    if (!userStr) return null;

    try {
      return JSON.parse(userStr) as User;
    } catch {
      return null;
    }
  },

  getCachedUserSnapshot: (): User | null => {
    if (typeof window === "undefined") return null;

    const token =
      localStorage.getItem(ACCESS_TOKEN_KEY) || getCookie(ACCESS_TOKEN_KEY);
    const userStr = localStorage.getItem(USER_KEY) || getCookie(USER_KEY);

    if (!token || !userStr) {
      cachedUserKey = null;
      cachedUserValue = null;
      return null;
    }

    const nextKey = `${token}::${userStr}`;
    if (nextKey === cachedUserKey) {
      return cachedUserValue;
    }

    try {
      cachedUserValue = JSON.parse(userStr) as User;
      cachedUserKey = nextKey;
      return cachedUserValue;
    } catch {
      cachedUserKey = null;
      cachedUserValue = null;
      return null;
    }
  },

  clearAuthSession: () => {
    if (typeof window === "undefined") return;

    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);

    deleteCookie(ACCESS_TOKEN_KEY);
    deleteCookie(REFRESH_TOKEN_KEY);
    deleteCookie(USER_KEY);

    cachedUserKey = null;
    cachedUserValue = null;
    notifyAuthChange();
  },

  isAuthenticated: (): boolean => {
    return !!tokenStorage.getAccessToken();
  },
};
