"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { auth } from "@/services/auth";
import { inviteNextPath } from "@/services/friends";
import { translateError } from "@/utils/errorTranslations";
import { validatePasswordStrength } from "@/utils/stats";
import { IconEye, IconEyeOff } from "../components/Icons";

function errorMessage(err: unknown, fallback: string) {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function RegisterPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email.trim() || !password || !confirmPassword) {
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
      await auth.register(email, password);
      setSuccess("Cuenta creada. Revisá tu email para confirmarla o iniciá sesión.");
      const next = inviteNextPath();
      router.push(next === "/" ? "/login" : `/login?next=${encodeURIComponent(next)}`);
    } catch (err: unknown) {
      setError(translateError(errorMessage(err, "No se pudo crear la cuenta")));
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
          <div className="text-center space-y-1">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Crear cuenta
            </h1>
            <p className="text-sm text-[#8fa196]">
              Registrá tus partidos y seguí tu evolución en cancha.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-[#8fa196] mb-1.5">
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="tu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
                className="w-full h-11 bg-[#111a15] border border-white/[0.08] rounded-xl px-3.5 text-sm text-white outline-none focus:border-emerald-500 transition-colors disabled:opacity-50"
                style={{ fontSize: "16px" }}
              />
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-[#8fa196] mb-1.5">
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="reg-password"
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
                Usá al menos 8 caracteres con mayúscula, minúscula y un número.
              </p>
            </div>

            <div>
              <label
                htmlFor="reg-confirm"
                className="block text-xs font-semibold text-[#8fa196] mb-1.5"
              >
                Confirmar contraseña
              </label>
              <div className="relative">
                <input
                  id="reg-confirm"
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
              {loading ? "Creando cuenta..." : "Crear cuenta"}
            </button>
          </form>

          <p className="text-center text-xs text-[#8fa196] pt-4 border-t border-white/[0.08]">
            ¿Ya tenés cuenta?{" "}
            <Link
              href="/login"
              className="font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              Iniciar sesión
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
