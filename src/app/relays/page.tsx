"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { RelayRoom } from "@/lib/parano1d/types";

export default function RelaysPage() {
  const [rooms, setRooms] = useState<RelayRoom[]>([]);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  async function load() {
    const response = await fetch("/api/relay/rooms", { cache: "no-store" });
    const data = (await response.json()) as { rooms: RelayRoom[] };
    setRooms(data.rooms);
  }

  useEffect(() => {
    let active = true;
    void fetch("/api/relay/rooms", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { rooms: RelayRoom[] }) => {
        if (active) setRooms(data.rooms);
      });
    return () => {
      active = false;
    };
  }, []);

  async function create() {
    if (name.trim().length < 3) return;
    setCreating(true);
    await fetch("/api/relay/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), difficulty: "Cipher" }),
    });
    setName("");
    setCreating(false);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.24em] text-cyan-200">Community chains</div>
          <h1 className="mt-2 text-4xl font-semibold glow-text">Active Relays</h1>
          <p className="mt-2 max-w-2xl text-slate-300">
            Join a live chain, watch the baton move, and take the next open stage.
          </p>
        </div>
        <div className="panel flex gap-2 rounded-full p-2">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Name a new relay"
            className="w-48 bg-transparent px-3 text-sm outline-none"
          />
          <button
            type="button"
            onClick={() => void create()}
            className="rounded-full bg-violet-500 px-4 py-2 text-sm font-medium"
          >
            {creating ? "Opening…" : "Open relay"}
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {rooms.map((room) => {
          const progress = Math.round((room.stage / room.maxStage) * 100);
          return (
            <article key={room.id} className="panel rounded-3xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-semibold">{room.name}</h2>
                  <p className="mt-1 text-sm text-slate-300">{room.tagline}</p>
                </div>
                <span className="rounded-full border border-white/10 px-3 py-1 text-xs">
                  {room.status === "live" ? "Live" : "Sealed"}
                </span>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-gradient-to-r from-violet-400 to-cyan-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-300 md:grid-cols-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.16em] text-slate-500">Stage</div>
                  <div className="text-white">
                    {room.stage}/{room.maxStage}
                  </div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-[0.16em] text-slate-500">Difficulty</div>
                  <div className="text-white">{room.difficulty}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-[0.16em] text-slate-500">Pool</div>
                  <div className="text-white">{room.rewardPool}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-[0.16em] text-slate-500">Solvers</div>
                  <div className="text-white">{room.solvers.length}</div>
                </div>
              </div>
              <div className="mt-4 text-xs text-slate-400">
                {room.solvers.length ? room.solvers.join(" · ") : "No solver has taken the first baton"}
              </div>
              <Link
                href={`/?relay=${room.id}`}
                className="mt-5 inline-flex rounded-full border border-cyan-300/30 bg-cyan-300/10 px-4 py-2 text-sm text-cyan-100"
              >
                Take the baton
              </Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
