"use client";

import { useEffect, useState } from "react";
import {
  friendsApi,
  SETUP_ERROR,
  type CompareSide,
  type FriendRow,
} from "@/services/friends";

const card = {
  background: "rgba(10, 25, 10, 0.9)",
  border: "1px solid rgba(255,255,255,0.1)",
};

function perGame(total: number, played: number) {
  if (!played) return 0;
  return total / played;
}

function tone(mine: number, theirs: number, isMine: boolean) {
  if (mine === theirs) return "#ffffff";
  const ahead = isMine ? mine > theirs : theirs > mine;
  return ahead ? "#22c55e" : "#9ca3af";
}

export default function FriendsPanel({ years }: { years: number[] }) {
  const [setupMissing, setSetupMissing] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [email, setEmail] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [rows, setRows] = useState<FriendRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [season, setSeason] = useState<number | "all">("all");
  const [format, setFormat] = useState<number | "all">("all");
  const [compare, setCompare] = useState<CompareSide[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    const [myName, list] = await Promise.all([friendsApi.myName(), friendsApi.list()]);
    setNameInput(myName ?? "");
    setRows(list);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await reload();
      } catch (e: any) {
        if (cancelled) return;
        if (e?.message === SETUP_ERROR) setSetupMissing(true);
        else setError(e?.message ?? "No se pudieron cargar los amigos");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setCompare(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setBusy(true);
        const data = await friendsApi.compare(selectedId, season, format);
        if (!cancelled) setCompare(data);
      } catch (e: any) {
        if (!cancelled) setError(e?.message ?? "No se pudo comparar");
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedId, season, format]);

  async function onSaveName() {
    try {
      setSavingName(true);
      setError(null);
      const normalized = nameInput.trim().replace(/\s+/g, " ");
      if (normalized.length >= 2) {
        try {
          const taken = (await friendsApi.search(normalized)).some(
            (hit) => hit.display_name.trim().replace(/\s+/g, " ").toLowerCase() === normalized.toLowerCase()
          );
          if (taken) {
            setError("Ese nombre ya está en uso");
            return;
          }
        } catch {
          // Si la búsqueda falla, igual guarda y la base rechaza el repetido.
        }
      }
      const saved = await friendsApi.setName(nameInput);
      setNameInput(saved);
      setNotice("Nombre guardado");
    } catch (e: any) {
      setError(e?.message ?? "No se pudo guardar el nombre");
    } finally {
      setSavingName(false);
    }
  }

  async function onInviteByEmail() {
    try {
      setBusy(true);
      setError(null);
      await friendsApi.requestByEmail(email);
      setEmail("");
      await reload();
      setNotice("Solicitud enviada");
    } catch (e: any) {
      if (e?.message === SETUP_ERROR) setSetupMissing(true);
      else setError(e?.message ?? "No se pudo enviar la solicitud");
    } finally {
      setBusy(false);
    }
  }

  async function onCopyLink() {
    try {
      setBusy(true);
      setError(null);
      const token = await friendsApi.createLink();
      const url = `${window.location.origin}/invite/${token}`;
      setInviteUrl(url);
      await navigator.clipboard.writeText(url);
      setNotice("Link copiado");
    } catch (e: any) {
      if (e?.message === SETUP_ERROR) setSetupMissing(true);
      else setError(e?.message ?? "No se pudo copiar el link");
    } finally {
      setBusy(false);
    }
  }

  async function onRespond(id: string, accept: boolean) {
    try {
      setBusy(true);
      setError(null);
      await friendsApi.respond(id, accept);
      await reload();
      setNotice(accept ? "Solicitud aceptada" : "Solicitud rechazada");
    } catch (e: any) {
      setError(e?.message ?? "No se pudo responder");
    } finally {
      setBusy(false);
    }
  }

  async function onRemove(id: string) {
    try {
      setBusy(true);
      setError(null);
      await friendsApi.remove(id);
      if (selectedId) setSelectedId(null);
      await reload();
      setNotice("Listo");
    } catch (e: any) {
      setError(e?.message ?? "No se pudo quitar");
    } finally {
      setBusy(false);
    }
  }

  if (setupMissing) {
    return (
      <div className="p-5 rounded-3xl" style={card}>
        <h2 className="text-sm font-black uppercase tracking-widest mb-2" style={{ color: "#22c55e" }}>
          Amigos
        </h2>
        <p className="text-sm text-gray-300 leading-relaxed">
          Falta activar la comparación en Supabase. Abrí el SQL Editor y ejecutá el archivo
          {" "}
          <span className="text-white font-bold">supabase/migrations/006_friends.sql</span>.
          Después recargá esta pantalla.
        </p>
      </div>
    );
  }

  const accepted = rows.filter((r) => r.status === "accepted");
  const incoming = rows.filter((r) => r.status === "pending" && r.incoming);
  const outgoing = rows.filter((r) => r.status === "pending" && !r.incoming);
  const mine = compare?.find((s) => s.side === "me");
  const theirs = compare?.find((s) => s.side === "friend");
  const selected = accepted.find((r) => r.user_id === selectedId);

  const rowsToShow =
    mine && theirs
      ? [
          { label: "PJ", mine: mine.played, theirs: theirs.played, digits: 0, compare: false },
          { label: "Victorias", mine: mine.win_rate, theirs: theirs.win_rate, digits: 0, suffix: "%", compare: true },
          {
            label: "Goles/PJ",
            mine: perGame(mine.goals, mine.played),
            theirs: perGame(theirs.goals, theirs.played),
            digits: 2,
            compare: true,
          },
          {
            label: "Asist/PJ",
            mine: perGame(mine.assists, mine.played),
            theirs: perGame(theirs.assists, theirs.played),
            digits: 2,
            compare: true,
          },
          { label: "MVP", mine: mine.mvps, theirs: theirs.mvps, digits: 0, compare: true },
          { label: "Racha", mine: mine.streak, theirs: theirs.streak, digits: 0, compare: true },
        ]
      : [];

  return (
    <div className="space-y-3">
      <div className="p-5 rounded-3xl" style={card}>
        <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-1">Tu nombre</p>
        <p className="text-xs text-gray-400 mb-3">
          Es el nombre que ve tu amigo en la comparación.
        </p>
        <div className="flex gap-2">
          <input
            value={nameInput}
            maxLength={20}
            placeholder="Ej: Facu"
            onChange={(e) => setNameInput(e.target.value)}
            className="flex-1 bg-white/5 border border-white/10 rounded-xl p-3 text-base outline-none focus:border-green-500"
            style={{ fontSize: "16px" }}
          />
          <button
            type="button"
            onClick={() => void onSaveName()}
            disabled={savingName}
            className="px-4 rounded-xl text-[10px] font-black uppercase text-black disabled:opacity-50"
            style={{ background: "#22c55e" }}
          >
            {savingName ? "..." : "Guardar"}
          </button>
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-300 px-1">{error}</p>
      )}
      {notice && !error && (
        <p className="text-sm text-green-300 px-1">{notice}</p>
      )}

      <div className="p-5 rounded-3xl" style={card}>
        <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-3">Agregar por email</p>
        <div className="flex gap-2">
          <input
            type="email"
            value={email}
            placeholder="amigo@email.com"
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void onInviteByEmail();
              }
            }}
            className="flex-1 bg-white/5 border border-white/10 rounded-xl p-3 text-base outline-none focus:border-green-500"
            style={{ fontSize: "16px" }}
          />
          <button
            type="button"
            disabled={busy || !email.trim()}
            onClick={() => void onInviteByEmail()}
            className="px-4 rounded-xl text-[10px] font-black uppercase text-black disabled:opacity-50"
            style={{ background: "#22c55e" }}
          >
            Invitar
          </button>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void onCopyLink()}
          className="w-full mt-3 py-3 rounded-xl text-[10px] font-black uppercase bg-white/10"
        >
          Copiar link de invitación
        </button>
        {inviteUrl && (
          <p className="text-[11px] text-gray-400 mt-2 break-all">{inviteUrl}</p>
        )}
      </div>

      {incoming.length > 0 && (
        <div className="p-5 rounded-3xl space-y-3" style={card}>
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Solicitudes</p>
          {incoming.map((row) => (
            <div key={row.friendship_id} className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold">{row.display_name}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onRespond(row.friendship_id, true)}
                  className="text-[9px] font-black uppercase text-black px-3 py-2 rounded-full"
                  style={{ background: "#22c55e" }}
                >
                  Aceptar
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onRespond(row.friendship_id, false)}
                  className="text-[9px] font-black uppercase text-red-300 px-3 py-2 rounded-full bg-white/10"
                >
                  Rechazar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="p-5 rounded-3xl" style={card}>
        <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-3">Amigos</p>
        {accepted.length === 0 && outgoing.length === 0 ? (
          <p className="text-sm text-gray-400">Todavía no agregaste a nadie.</p>
        ) : (
          <ul className="space-y-2">
            {outgoing.map((row) => (
              <li key={row.friendship_id} className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold">{row.display_name}</p>
                  <p className="text-[9px] uppercase font-bold text-gray-500">Solicitud enviada</p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onRemove(row.friendship_id)}
                  className="text-[9px] font-black uppercase text-gray-400"
                >
                  Cancelar
                </button>
              </li>
            ))}
            {accepted.map((row) => (
              <li key={row.friendship_id} className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedId(row.user_id)}
                  className="text-left min-w-0 flex-1"
                >
                  <p className="text-sm font-bold truncate">{row.display_name}</p>
                  <p className="text-[9px] uppercase font-bold text-gray-500">Ver comparación</p>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onRemove(row.friendship_id)}
                  className="text-[9px] font-black uppercase text-red-300"
                >
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selected && (
        <div className="p-5 rounded-3xl" style={card}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-black uppercase" style={{ color: "#22c55e" }}>
              Vos vs {selected.display_name}
            </h3>
            <button type="button" onClick={() => setSelectedId(null)} className="text-gray-400 text-lg">
              ×
            </button>
          </div>

          <div className="flex overflow-x-auto gap-2 pb-2 no-scrollbar">
            <button type="button" onClick={() => setFormat("all")} className={chip(format === "all")}>
              Global
            </button>
            {[5, 7, 8, 11].map((f) => (
              <button key={f} type="button" onClick={() => setFormat(f)} className={chip(format === f)}>
                F{f}
              </button>
            ))}
          </div>
          <div className="flex overflow-x-auto gap-2 pb-3 no-scrollbar">
            <button type="button" onClick={() => setSeason("all")} className={chip(season === "all")}>
              Todas
            </button>
            {years.map((year) => (
              <button key={year} type="button" onClick={() => setSeason(year)} className={chip(season === year)}>
                {year}
              </button>
            ))}
          </div>

          {busy && <p className="text-sm text-gray-400">Calculando...</p>}

          {mine && theirs && (
            <>
              <div className="grid grid-cols-3 text-[10px] font-black uppercase text-gray-500 mb-2">
                <span />
                <span className="text-center text-white">Vos</span>
                <span className="text-center">{selected.display_name}</span>
              </div>
              <div className="space-y-2">
                {rowsToShow.map((row) => (
                  <div key={row.label} className="grid grid-cols-3 items-center">
                    <span className="text-[10px] font-black uppercase text-gray-400">{row.label}</span>
                    <span
                      className="text-center text-sm font-black"
                      style={{ color: row.compare ? tone(row.mine, row.theirs, true) : "#fff" }}
                    >
                      {row.mine.toFixed(row.digits)}
                      {row.suffix ?? ""}
                    </span>
                    <span
                      className="text-center text-sm font-black"
                      style={{ color: row.compare ? tone(row.mine, row.theirs, false) : "#fff" }}
                    >
                      {row.theirs.toFixed(row.digits)}
                      {row.suffix ?? ""}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-gray-500 mt-3 text-center">
                {mine.wins}-{mine.draws}-{mine.losses}
                {"  ·  "}
                {theirs.wins}-{theirs.draws}-{theirs.losses}
                {"  "}
                V-E-D
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function chip(active: boolean) {
  return `px-4 py-2 rounded-full text-[10px] font-black uppercase whitespace-nowrap ${
    active ? "bg-green-500 text-black" : "bg-white/10 text-white"
  }`;
}
