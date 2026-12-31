"use client";

import { useState, FormEvent, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "../providers/AuthProvider";
import { inviteNextPath } from "@/services/friends";
import { IconEye, IconEyeOff } from "../components/Icons";

function errorMessage(err: unknown, fallback: string) {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function LoginPage() {
  const { login, me, loading } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [nextPath] = useState(() => inviteNextPath());

  // Redirigir si llega con un enlace de recuperación de contraseña en el hash
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    if (hashParams.get("type") === "recovery") {
      router.replace(`/reset-password${window.location.hash}`);
    }
  }, [router]);

  // Redirigir si ya está autenticado
  useEffect(() => {
    if (!loading && me) {
      router.replace(inviteNextPath());
    }
  }, [me, loading, router]);

  async function onLogin(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Por favor completá todos los campos");
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await login(email, password);
      router.replace(inviteNextPath());
    } catch (err: unknown) {
      setError(errorMessage(err, "No se pudo iniciar sesión"));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen text-[#f4f8f5] flex flex-col">
      <header className="h-14 px-4 sm:px-6 bg-[#041d0f]/80 backdrop-blur-md border-b border-white/[0.11] flex items-center">
        <Link href="/login" className="font-display text-2xl font-bold tracking-tight text-white">
          Fut<span className="text-emerald-400">Stats</span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md surface-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-1">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Iniciar sesión
            </h1>
            <p className="text-sm text-[#8fa196]">
              Accedé a tus partidos, estadísticas y logros.
            </p>
          </div>

          <form onSubmit={onLogin} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-[#8fa196] mb-1.5">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="tu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isSubmitting || loading}
                className="w-full h-11 bg-[#111a15] border border-white/[0.08] rounded-xl px-3.5 text-sm text-white outline-none focus:border-emerald-500 transition-colors disabled:opacity-50"
                style={{ fontSize: "16px" }}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="block text-xs font-semibold text-[#8fa196]">
                  Contraseña
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isSubmitting || loading}
                  className="w-full h-11 bg-[#111a15] border border-white/[0.08] rounded-xl px-3.5 pr-11 text-sm text-white outline-none focus:border-emerald-500 transition-colors disabled:opacity-50"
                  style={{ fontSize: "16px" }}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  onClick={() => setShowPassword((v) => !v)}
                  disabled={isSubmitting || loading}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg text-[#8fa196] hover:text-white flex items-center justify-center transition-colors disabled:opacity-40"
                >
                  {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl px-3.5 py-2.5 bg-red-500/10 border border-red-500/30 text-xs text-red-300"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || loading}
              className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? "Iniciando sesión..." : "Iniciar sesión"}
            </button>
          </form>

          <p className="text-center text-xs text-[#8fa196] pt-4 border-t border-white/[0.08]">
            ¿Todavía no tenés cuenta?{" "}
            <Link
              href={
                nextPath === "/"
                  ? "/register"
                  : `/register?next=${encodeURIComponent(nextPath)}`
              }
              className="font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              Crear cuenta
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
