"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { auth, type MeResponse } from "@/services/auth";

type AuthState = {
  me: MeResponse | null;
  loading: boolean;
  refresh: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      const u = await auth.me();
      setMe(u);
    } catch {
      setMe(null);
    }
  }

  async function login(email: string, password: string) {
    await auth.login(email, password);
  }

  async function logout() {
    await auth.logout();
    setMe(null);
  }

  useEffect(() => {
    let active = true;

    // Verificar usuario autenticado contra el servidor (no solo caché local)
    supabase.auth
      .getUser()
      .then(({ data: { user }, error }) => {
        if (!active) return;
        if (!error && user) {
          setMe({
            id: user.id,
            email: user.email || "",
          });
        } else {
          setMe(null);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setMe(null);
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session?.user) {
        setMe({
          id: session.user.id,
          email: session.user.email || "",
        });
      } else {
        setMe(null);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <Ctx.Provider value={{ me, loading, refresh, login, logout }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return v;
}
