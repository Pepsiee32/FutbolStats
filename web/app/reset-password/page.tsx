"use client";

import { useState, FormEvent, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { translateError } from "@/utils/errorTranslations";
import { validatePasswordStrength } from "@/utils/stats";
import { IconEye, IconEyeOff } from "../components/Icons";

export const dynamic = "force-dynamic";

function errorMessage(err: unknown, fallback: string) {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

function ResetPasswordContent() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingToken, setCheckingToken] = useState(true);
  const [validToken, setValidToken] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    let active = true;

    const handleTokenExchange = async () => {
      if (typeof window === "undefined") return;

      try {
        // 1. Flujo PKCE seguro (?code=...)
        const queryParams = new URLSearchParams(window.location.search);
        const code = queryParams.get("code");
        if (code) {
          const { data, error: codeError } = await supabase.auth.exchangeCodeForSession(code);
          window.history.replaceState(null, "", window.location.pathname);
          if (!active) return;
          if (codeError || !data.session) {
            setError(
              codeError
                ? translateError(codeError.message)
                : "Enlace inválido o expirado. Solicitá uno nuevo.",
            );
            setCheckingToken(false);
            return;
          }
          setValidToken(true);
          setCheckingToken(false);
          return;
        }

        // 2. Flujo implícito únicamente desde el hash (#access_token=...&type=recovery)
        // Nunca aceptar access_token en query string para evitar filtraciones en logs/historial.
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const accessToken = hashParams.get("access_token");
        const refreshToken = hashParams.get("refresh_token");
        const type = hashParams.get("type");

        if (accessToken && refreshToken && type === "recovery") {
          const { data, error: sessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          window.history.replaceState(null, "", window.location.pathname);
          if (!active) return;
          if (sessionError || !data.session) {
            setError(
              sessionError
                ? translateError(sessionError.message)
                : "Enlace inválido o expirado. Solicitá uno nuevo.",
            );
            setCheckingToken(false);
            return;
          }
          setValidToken(true);
          setCheckingToken(false);
          return;
        }

        if (!active) return;
        setError("Enlace inválido o expirado. Por favor solicitá un nuevo enlace de recuperación.");
        setCheckingToken(false);
      } catch {
        if (!active) return;
        setError("No se pudo validar el enlace. Solicitá uno nuevo.");
        setCheckingToken(false);
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" && session) {
        setValidToken(true);
        setError(null);
        setCheckingToken(false);
      }
    });

    void handleTokenExchange();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!password || !confirmPassword) {
      setError("Por favor completá todos los campos");
      return;
    }

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }

    const strengthError = validatePasswordStrength(password);
    if (strengthError) {
      setError(strengthError);
      return;
    }

    try {
      setLoading(true);
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Sesión de recuperación vencida. Solicitá un nuevo enlace.");
      }

      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        throw new Error(translateError(updateError.message));
      }

      setSuccess("Contraseña actualizada correctamente. Ya podés iniciar sesión.");
      router.replace("/login");
    } catch (err: unknown) {
      setError(translateError(errorMessage(err, "No se pudo actualizar la contraseña")));
    } finally {
      setLoading(false);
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
          {checkingToken ? (
            <p className="text-sm text-[#8fa196] text-center py-6">Validando enlace...</p>
          ) : !validToken ? (
            <div className="space-y-5 text-center">
              <div className="space-y-1">
                <h1 className="font-display text-3xl font-bold text-white">Enlace no válido</h1>
                <p className="text-sm text-[#8fa196]">
                  {error || "Este enlace venció o ya fue utilizado."}
                </p>
              </div>
              <Link
                href="/forgot-password"
                className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm flex items-center justify-center transition-colors"
              >
                Solicitar nuevo enlace
              </Link>
            </div>
          ) : (
            <>
              <div className="text-center space-y-1">
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  Nueva contraseña
                </h1>
                <p className="text-sm text-[#8fa196]">
                  Elegí una contraseña segura para tu cuenta.
                </p>
              </div>

              <form onSubmit={onSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="reset-password"
                    className="block text-xs font-semibold text-[#8fa196] mb-1.5"
                  >
                    Nueva contraseña
                  </label>
                  <div className="relative">
                    <input
                      id="reset-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Mínimo 8 caracteres"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={8}
                      disabled={loading}
                      className="w-full h-11 bg-[#111a15] border border-white/[0.08] rounded-xl px-3.5 pr-11 text-sm text-white outline-none focus:border-emerald-500 transition-colors disabled:opacity-50"
                      style={{ fontSize: "16px" }}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                      onClick={() => setShowPassword((v) => !v)}
                      disabled={loading}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg text-[#8fa196] hover:text-white flex items-center justify-center transition-colors"
                    >
                      {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                    </button>
                  </div>
                  <p className="text-[11px] text-[#6f8277] mt-1">
                    Al menos 8 caracteres con mayúscula, minúscula y número.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm"
                    className="block text-xs font-semibold text-[#8fa196] mb-1.5"
                  >
                    Confirmar contraseña
                  </label>
                  <div className="relative">
                    <input
                      id="reset-confirm"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Repetí tu contraseña"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={8}
                      disabled={loading}
                      className="w-full h-11 bg-[#111a15] border border-white/[0.08] rounded-xl px-3.5 pr-11 text-sm text-white outline-none focus:border-emerald-500 transition-colors disabled:opacity-50"
                      style={{ fontSize: "16px" }}
                    />
                    <button
                      type="button"
                      aria-label={showConfirmPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      disabled={loading}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg text-[#8fa196] hover:text-white flex items-center justify-center transition-colors"
                    >
                      {showConfirmPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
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
                {success && (
                  <div
                    role="status"
                    className="rounded-xl px-3.5 py-2.5 bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300"
                  >
                    {success}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {loading ? "Actualizando..." : "Actualizar contraseña"}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen text-[#f4f8f5] flex items-center justify-center">
          <p className="text-sm text-[#8fa196]">Cargando...</p>
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
