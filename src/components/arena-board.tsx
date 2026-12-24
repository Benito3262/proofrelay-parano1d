"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ChainLinks } from "@/components/chain-links";
import { CircuitPuzzle } from "@/components/puzzles/circuit-puzzle";
import { HashPuzzle } from "@/components/puzzles/hash-puzzle";
import { QuantumPuzzle } from "@/components/puzzles/quantum-puzzle";
import { WeavePuzzle } from "@/components/puzzles/weave-puzzle";
import { useIdentity } from "@/components/identity-provider";
import type {
  CircuitSolution,
  QuantumGate,
  RelayRelic,
  RelayRoom,
  StagePuzzle,
  StageSolution,
} from "@/lib/parano1d/types";
import { playVerifyFail, playVerifySuccess } from "@/lib/sound";

type RoomPayload = {
  room: RelayRoom;
  puzzle: StagePuzzle | null;
};

function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = String(Math.floor(total / 60)).padStart(2, "0");
  const seconds = String(total % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function ArenaBoard() {
  const params = useSearchParams();
  const relayId = params.get("relay") ?? "aurora-prime";
  const { identity } = useIdentity();
  const [payload, setPayload] = useState<RoomPayload | null>(null);
  const [circuit, setCircuit] = useState<CircuitSolution>({ a: 0, b: 0, c: 0 });
  const [nonce, setNonce] = useState("");
  const [gates, setGates] = useState<QuantumGate[]>([]);
  const [picks, setPicks] = useState<number[]>([]);
  const [status, setStatus] = useState<"idle" | "checking" | "ok" | "fail">("idle");
  const [message, setMessage] = useState("Align the live stage and submit the proof.");
  const [relic, setRelic] = useState<RelayRelic | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [copied, setCopied] = useState(false);

  const applyRoom = useCallback((data: RoomPayload, resetPlay = true) => {
    setPayload(data);
    setStartedAt(Date.now());
    setNow(Date.now());
    setCircuit({ a: 0, b: 0, c: 0 });
    setNonce("");
    setGates([]);
    setPicks([]);
    if (!resetPlay) return;
    setRelic(null);
    setStatus("idle");
  }, []);

  const load = useCallback(async (resetPlay = true) => {
    const response = await fetch(`/api/relay/rooms/${relayId}`, { cache: "no-store" });
    const data = (await response.json()) as RoomPayload;
    applyRoom(data, resetPlay);
  }, [applyRoom, relayId]);

  useEffect(() => {
    let active = true;
    void fetch(`/api/relay/rooms/${relayId}`, { cache: "no-store" })
      .then((response) => response.json())
      .then((data: RoomPayload) => {
        if (active) applyRoom(data);
      });
    return () => {
      active = false;
    };
  }, [applyRoom, relayId]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  const puzzle = payload?.puzzle ?? null;
  const room = payload?.room;
  const elapsed = now - startedAt;

  const solution: StageSolution | null = useMemo(() => {
    if (!puzzle) return null;
    if (puzzle.kind === "circuit") return circuit;
    if (puzzle.kind === "hash-prefix" || puzzle.kind === "seal") return { nonce };
    if (puzzle.kind === "quantum") return { gates };
    return { picks };
  }, [puzzle, circuit, nonce, gates, picks]);

  async function submit() {
    if (!identity || !room || !puzzle || !solution) return;
    setStatus("checking");
    setMessage("Verifying predecessor link and ABI 3 stage call…");
    const response = await fetch("/api/relay/proofs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        relayId: room.id,
        stage: puzzle.stage,
        solver: identity.address,
        handle: identity.handle,
        predecessor: puzzle.predecessor,
        solution,
        elapsedMs: Date.now() - startedAt,
      }),
    });
    const result = (await response.json()) as {
      ok: boolean;
      reason?: string;
      relic?: RelayRelic;
      room?: RelayRoom;
    };
    if (!result.ok) {
      playVerifyFail();
      setStatus("fail");
      setMessage(result.reason ?? "Proof rejected.");
      return;
    }
    playVerifySuccess();
    setStatus("ok");
    setRelic(result.relic ?? null);
    setMessage("Proof accepted. Relay Relic minted. Pass the baton.");
    await load(false);
    window.setTimeout(() => {
      setStatus("idle");
      setMessage("Align the live stage and submit the proof.");
    }, 2200);
  }

  const handoff =
    typeof window === "undefined"
      ? `/?relay=${relayId}`
      : `${window.location.origin}/?relay=${relayId}`;

  if (!room) {
    return <div className="panel rounded-3xl p-8 text-slate-300">Opening the live relay…</div>;
  }

  return (
    <div className="space-y-6">
      <section className="panel overflow-hidden rounded-[28px]">
        <div className="grid gap-6 p-6 md:grid-cols-[1.3fr_0.7fr] md:p-8">
          <div>
            <div className="text-xs uppercase tracking-[0.28em] text-cyan-200">Live quantum relay</div>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight glow-text md:text-5xl">
              {room.name}
            </h1>
            <p className="mt-3 max-w-2xl text-slate-300">{room.tagline}</p>
            <div className="mt-6 flex flex-wrap gap-3 text-sm">
              <span className="rounded-full border border-white/10 px-3 py-1">{room.difficulty}</span>
              <span className="rounded-full border border-white/10 px-3 py-1">{room.rewardPool}</span>
              <span className="rounded-full border border-white/10 px-3 py-1">
                Stage {Math.min(room.stage + 1, room.maxStage)} / {room.maxStage}
              </span>
              <span className="rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1 font-mono">
                {formatClock(elapsed)}
              </span>
            </div>
          </div>
          <div className="rounded-3xl border border-white/10 bg-black/20 p-5">
            <div className="text-xs uppercase tracking-[0.18em] text-slate-400">Chain head</div>
            <div className="mt-2 break-all font-mono text-xs text-cyan-100">{room.chainHead}</div>
            <div className="mt-4 text-xs uppercase tracking-[0.18em] text-slate-400">Active solvers</div>
            <div className="mt-2 text-sm text-white">
              {room.solvers.length ? room.solvers.join(" · ") : "First baton is open"}
            </div>
          </div>
        </div>
      </section>

      <ChainLinks links={room.links} liveStage={room.status === "sealed" ? 0 : room.stage + 1} />

      <section className="panel rounded-[28px] p-6 md:p-8">
        {room.status === "sealed" || !puzzle ? (
          <div>
            <h2 className="text-2xl font-semibold">Relay sealed</h2>
            <p className="mt-2 text-slate-300">
              Five proofs locked. Open another chain from Relays or start a fresh room.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-xs uppercase tracking-[0.22em] text-violet-200">
                  Stage {puzzle.stage} · {puzzle.kind}
                </div>
                <h2 className="mt-2 text-3xl font-semibold">{puzzle.title}</h2>
                <p className="mt-2 text-slate-300">{puzzle.brief}</p>
              </div>
              <motion.div
                animate={
                  status === "checking"
                    ? { opacity: [0.5, 1, 0.5] }
                    : status === "ok"
                      ? { scale: [1, 1.04, 1] }
                      : { opacity: 1 }
                }
                className={`rounded-full px-4 py-2 text-sm ${
                  status === "ok"
                    ? "bg-cyan-300/20 text-cyan-100"
                    : status === "fail"
                      ? "bg-rose-400/15 text-rose-100"
                      : "bg-white/5 text-slate-300"
                }`}
              >
                {message}
              </motion.div>
            </div>

            {puzzle.kind === "circuit" ? (
              <CircuitPuzzle
                target={Number(puzzle.public.target)}
                value={circuit}
                onChange={setCircuit}
              />
            ) : null}
            {puzzle.kind === "hash-prefix" || puzzle.kind === "seal" ? (
              <HashPuzzle
                predecessor={puzzle.predecessor}
                prefix={String(puzzle.public.prefix)}
                nonce={nonce}
                onChange={setNonce}
              />
            ) : null}
            {puzzle.kind === "quantum" ? (
              <QuantumPuzzle
                targetLabel={String(puzzle.public.targetLabel)}
                gates={gates}
                onChange={setGates}
              />
            ) : null}
            {puzzle.kind === "weave" ? (
              <WeavePuzzle
                shards={puzzle.public.shards as number[]}
                lock={Number(puzzle.public.lock)}
                picks={picks}
                onChange={setPicks}
              />
            ) : null}

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void submit()}
                className="rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950"
              >
                Submit stage proof
              </button>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(handoff);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1600);
                }}
                className="rounded-full border border-white/15 px-5 py-2.5 text-sm text-white"
              >
                {copied ? "Handoff link copied" : "Copy handoff link"}
              </button>
            </div>
            {relic ? (
              <div className="mt-5 rounded-2xl border border-cyan-300/30 bg-cyan-300/10 p-4 text-sm text-cyan-50">
                Relay Relic #{relic.serial} · {relic.rarity} · {relic.fingerprint.slice(0, 24)}
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
