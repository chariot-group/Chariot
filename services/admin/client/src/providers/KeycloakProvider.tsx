"use client";

import Keycloak, { KeycloakInitOptions } from "keycloak-js";
import { createContext, useContext, useEffect, useState, ReactNode, useRef } from "react";
import { setKeycloakInstance } from "@/services/ApiService";
import { stripOidcCallbackParams } from "@/lib/stripOidcCallbackParams";

interface KeycloakContextType {
  keycloak: Keycloak | null;
  authenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
  token: string | null;
  logout: () => void;
}

const KeycloakContext = createContext<KeycloakContextType>({
  keycloak: null,
  authenticated: false,
  isAdmin: false,
  loading: true,
  token: null,
  logout: () => {},
});

export function useKeycloak() {
  return useContext(KeycloakContext);
}

function hasAdminRole(kc: Keycloak): boolean {
  const realmRoles: string[] = (kc.tokenParsed as Record<string, unknown> | undefined)?.realm_access
    ? ((kc.tokenParsed as Record<string, { roles?: string[] }>).realm_access?.roles ?? [])
    : [];
  return realmRoles.includes("admin");
}

type KeycloakInit = { kc: Keycloak; auth: boolean };

/**
 * One Keycloak init per page load. React StrictMode (dev) runs effects twice: a second
 * `init()` finds the login callback already consumed and redirects to the login page again,
 * which loops forever.
 */
let keycloakInitPromise: Promise<KeycloakInit> | null = null;

function initKeycloakOnce(): Promise<KeycloakInit> {
  keycloakInitPromise ??= (async () => {
    const kc = new Keycloak({
      url: process.env.NEXT_PUBLIC_KEYCLOAK_URL ?? "http://localhost:8080",
      realm: process.env.NEXT_PUBLIC_KEYCLOAK_REALM ?? "chariot",
      clientId: process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID ?? "chariot-app",
    });
    const initOptions: KeycloakInitOptions = {
      onLoad: "login-required",
      checkLoginIframe: false,
      pkceMethod: "S256",
    };
    const auth = await kc.init(initOptions);
    return { kc, auth };
  })();
  return keycloakInitPromise;
}

export function KeycloakProvider({ children }: { children: ReactNode }) {
  const [keycloak, setKeycloak] = useState<Keycloak | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    let cancelled = false;
    const initKeycloak = async () => {
      try {
        const { kc, auth } = await initKeycloakOnce();
        // Effect already cleaned up (StrictMode): the remounted effect does the work.
        if (cancelled) return;
        const admin = auth ? hasAdminRole(kc) : false;

        if (auth && !admin) {
          // Authenticated but not admin — show access denied then logout
          setKeycloak(kc);
          setAuthenticated(true);
          setIsAdmin(false);
          setLoading(false);
          return;
        }

        setKeycloak(kc);
        setAuthenticated(auth);
        setIsAdmin(admin);
        setToken(kc.token ?? null);

        if (auth) {
          setKeycloakInstance(kc);

          refreshIntervalRef.current = setInterval(async () => {
            try {
              const refreshed = await kc.updateToken(70);
              if (refreshed) setToken(kc.token ?? null);
            } catch {
              kc.logout();
            }
          }, 60_000);
        }
      } catch (err) {
        console.error("Keycloak init failed", err);
      } finally {
        if (!cancelled) {
          stripOidcCallbackParams();
          setLoading(false);
        }
      }
    };

    initKeycloak();

    return () => {
      cancelled = true;
      if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current);
    };
  }, []);

  const logout = () => keycloak?.logout();

  return (
    <KeycloakContext.Provider value={{ keycloak, authenticated, isAdmin, loading, token, logout }}>
      {children}
    </KeycloakContext.Provider>
  );
}
