"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "../../providers/AuthProvider";
import { friendsApi, isValidInviteToken, type FriendInvitePreview } from "@/services/friends";
import { IconUsers } from "../../components/Icons";

function errorMessage(err: unknown, fallback: string) {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function InvitePage() {
  const params = useParams<{ token: string }>();
  const rawToken = typeof params.token === "string" ? params.token.trim() : "";
  const tokenValid = isValidInviteToken(rawToken);
  const token = tokenValid ? rawToken : "";
  const { me, loading } = useAuth();
  const router = useRouter();

  const [preview, setPreview] = useState<FriendInvitePreview | null>(null);
  const [checking, setChecking] = useState(tokenValid);
  const [accepting, setAccepting] = useState(false);
  const [acceptedName, setAcceptedName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading || !tokenValid) return;
    if (!me) {
      router.replace(`/login?next=${encodeURIComponent(`/invite/${token}`)}`);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        setChecking(true);
        setError(null);
        const info = await friendsApi.previewLink(token);
        if (cancelled) return;
        setPreview(info);
      } catch (err: unknown) {
        if (cancelled) return;
        setError(errorMessage(err, "El enlace de invitación no es válido o venció"));
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loading, me, token, tokenValid, router]);

  async function handleAccept() {
    if (!tokenValid || !token || accepting) return;
    try {
      setAccepting(true);
      setError(null);
      const name = await friendsApi.acceptLink(token);
      setAcceptedName(name);
    } catch (err: unknown) {
      setError(errorMessage(err, "No se pudo aceptar la invitación"));
    } finally {
      setAccepting(false);
    }
  }

  const displayError = !tokenValid
    ? "El enlace de invitación no es válido o está incompleto."
    : error;
  const isChecking = tokenValid && checking;

  return (
    <div className="min-h-screen text-[#f4f8f5] flex flex-col">
      <header className="h-14 px-4 sm:px-6 bg-[#041d0f]/80 backdrop-blur-md border-b border-white/[0.11] flex items-center">
        <Link href="/" className="font-display text-2xl font-bold tracking-tight text-white">
          Fut<span className="text-emerald-400">Stats</span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md surface-card rounded-2xl p-6 sm:p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center mx-auto">
            <IconUsers size={22} />
          </div>

          {loading || isChecking ? (
            <p className="text-sm text-[#8fa196]">Verificando invitación...</p>
          ) : acceptedName ? (
            <>
              <div className="space-y-1">
                <h1 className="font-display text-3xl font-bold text-white">Amistad confirmada</h1>
                <p className="text-sm text-[#9eb0a5]">
                  Ya sos amigo de <strong className="text-white">{acceptedName}</strong>. Ahora pueden
                  comparar sus estadísticas en FutStats.
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.replace("/?tab=amigos")}
                className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm transition-colors cursor-pointer"
              >
                Ir a Amigos
              </button>
            </>
          ) : displayError ? (
            <>
              <div className="space-y-1">
                <h1 className="font-display text-3xl font-bold text-white">
                  No pudimos abrir la invitación
                </h1>
                <p className="text-sm text-red-300">{displayError}</p>
              </div>
              <Link
                href="/"
                className="w-full h-11 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-sm font-semibold text-white flex items-center justify-center transition-colors"
              >
                Volver a FutStats
              </Link>
            </>
          ) : preview?.isSelf ? (
            <>
              <div className="space-y-1">
                <h1 className="font-display text-3xl font-bold text-white">Es tu propio link</h1>
                <p className="text-sm text-[#9eb0a5]">
                  Compartí este enlace con tus compañeros de fútbol para sumarlos a tu lista de amigos.
                </p>
              </div>
              <Link
                href="/?tab=amigos"
                className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm flex items-center justify-center transition-colors"
              >
                Volver a Amigos
              </Link>
            </>
          ) : preview?.alreadyFriends ? (
            <>
              <div className="space-y-1">
                <h1 className="font-display text-3xl font-bold text-white">Ya son amigos</h1>
                <p className="text-sm text-[#9eb0a5]">
                  Vos y <strong className="text-white">{preview.inviterName}</strong> ya están conectados.
                </p>
              </div>
              <Link
                href="/?tab=amigos"
                className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm flex items-center justify-center transition-colors"
              >
                Comparar estadísticas
              </Link>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <h1 className="font-display text-3xl font-bold text-white">
                  Invitación de amistad
                </h1>
                <p className="text-sm text-[#9eb0a5] leading-relaxed">
                  {preview?.previewAvailable ? (
                    <>
                      <strong className="text-white">{preview.inviterName}</strong> te invitó a
                      conectarse en FutStats para comparar estadísticas globales (solo totales, nunca
                      tus notas ni partidos individuales).
                    </>
                  ) : (
                    "Recibiste una invitación para conectar tu cuenta en FutStats y comparar estadísticas totales."
                  )}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <Link
                  href="/"
                  className="flex-1 h-11 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-semibold text-[#c7d3cc] hover:text-white flex items-center justify-center transition-colors"
                >
                  Rechazar
                </Link>
                <button
                  type="button"
                  disabled={accepting}
                  onClick={() => void handleAccept()}
                  className="flex-1 h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {accepting ? "Aceptando..." : "Aceptar amistad"}
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
