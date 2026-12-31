"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "../../providers/AuthProvider";
import { friendsApi } from "@/services/friends";

export default function InvitePage() {
  const params = useParams<{ token: string }>();
  const token = typeof params.token === "string" ? params.token : "";
  const { me, loading } = useAuth();
  const router = useRouter();
  const [message, setMessage] = useState("Aceptando invitación...");
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (loading || !token) return;
    if (!me) {
      router.replace(`/login?next=${encodeURIComponent(`/invite/${token}`)}`);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const name = await friendsApi.acceptLink(token);
        if (cancelled) return;
        setOk(true);
        setMessage(`Ya son amigos con ${name}.`);
      } catch (e: any) {
        if (cancelled) return;
        setOk(false);
        setMessage(e?.message ?? "No se pudo aceptar el link");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loading, me, token, router]);

  return (
    <main
      className="min-h-screen text-white flex items-center justify-center p-6"
      style={{ background: "#052e16" }}
    >
      <div
        className="w-full max-w-md p-8 rounded-3xl text-center"
        style={{
          background: "rgba(10, 25, 10, 0.95)",
          border: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        <p className="text-sm font-bold mb-6">{message}</p>
        {ok && (
          <button
            type="button"
            onClick={() => router.replace("/")}
            className="px-5 py-3 rounded-xl text-[10px] font-black uppercase text-black"
            style={{ background: "#22c55e" }}
          >
            Ir a FutStats
          </button>
        )}
      </div>
    </main>
  );
}
