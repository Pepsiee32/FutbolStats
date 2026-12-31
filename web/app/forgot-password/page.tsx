"use client";

import { useState, FormEvent, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { auth } from "@/services/auth";
import { translateError } from "@/utils/errorTranslations";

function errorMessage(err: unknown, fallback: string) {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  useEffect(() => {
    let active = true;
    auth
      .me()
      .then(() => {
        if (active) router.replace("/");
      })
      .catch(() => {
        // Usuario no autenticado, puede continuar
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError("Por favor ingresá tu email");
      return;
    }

    try {
      setLoading(true);
      await auth.resetPassword(email);
      setEmailSent(true);
    } catch (err: unknown) {
      setError(translateError(errorMessage(err, "No se pudo procesar la solicitud")));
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
              Recuperar contraseña
            </h1>
            <p className="text-sm text-[#8fa196]">
              Ingresá tu email y te enviaremos un enlace para restablecerla.
            </p>
          </div>

          {!emailSent ? (
            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label htmlFor="forgot-email" className="block text-xs font-semibold text-[#8fa196] mb-1.5">
                  Email
                </label>
                <input
                  id="forgot-email"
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
                disabled={loading}
                className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                {loading ? "Enviando..." : "Enviar enlace de recuperación"}
              </button>

              <div className="text-center pt-4 border-t border-white/[0.08]">
                <Link
                  href="/login"
                  className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  Volver a iniciar sesión
                </Link>
              </div>
            </form>
          ) : (
            <div className="space-y-5">
              <div
                role="status"
                className="rounded-xl p-4 bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-200 space-y-2"
              >
                <p className="font-semibold text-white">Revisá tu correo</p>
                <p className="text-xs text-[#c7d3cc] leading-relaxed">
                  Si existe una cuenta registrada con <strong className="text-white">{email}</strong>,
                  te enviamos un enlace para restablecer tu contraseña.
                </p>
                <p className="text-xs text-[#8fa196] leading-relaxed">
                  Si no lo ves en unos minutos, revisá también la carpeta de spam o correo no deseado.
                </p>
              </div>

              <Link
                href="/login"
                className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm flex items-center justify-center transition-colors"
              >
                Volver a iniciar sesión
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
