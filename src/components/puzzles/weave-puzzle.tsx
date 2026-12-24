"use client";

import { playTap } from "@/lib/sound";

export function WeavePuzzle({
  shards,
  lock,
  picks,
  onChange,
}: {
  shards: number[];
  lock: number;
  picks: number[];
  onChange: (picks: number[]) => void;
}) {
  const mixed = picks.reduce((acc, pick) => acc ^ shards[pick], 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        {shards.map((shard, index) => {
          const active = picks.includes(index);
          return (
            <button
              key={`${shard}-${index}`}
              type="button"
              onClick={() => {
                playTap();
                if (active) onChange(picks.filter((pick) => pick !== index));
                else if (picks.length < 3) onChange([...picks, index]);
              }}
              className={`rounded-2xl border px-4 py-5 text-left ${
                active ? "border-cyan-300/50 bg-cyan-300/15" : "border-white/10 bg-white/5"
              }`}
            >
              <div className="text-xs uppercase tracking-[0.18em] text-slate-400">Shard {index}</div>
              <div className="mt-2 font-mono text-2xl">{shard.toString(16).padStart(2, "0")}</div>
            </button>
          );
        })}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-violet-300/30 bg-violet-400/10 p-4">
          <div className="text-xs uppercase tracking-[0.18em] text-violet-200">Woven XOR</div>
          <div className="mt-2 font-mono text-2xl">{mixed.toString(16).padStart(2, "0")}</div>
        </div>
        <div className="rounded-2xl border border-cyan-300/30 bg-cyan-300/10 p-4">
          <div className="text-xs uppercase tracking-[0.18em] text-cyan-200">Lock byte</div>
          <div className="mt-2 font-mono text-2xl">{lock.toString(16).padStart(2, "0")}</div>
        </div>
      </div>
    </div>
  );
}
