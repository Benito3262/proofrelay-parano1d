"use client";

import { playTap } from "@/lib/sound";
import type { CircuitSolution } from "@/lib/parano1d/types";

export function CircuitPuzzle({
  target,
  value,
  onChange,
}: {
  target: number;
  value: CircuitSolution;
  onChange: (next: CircuitSolution) => void;
}) {
  const rails: Array<keyof CircuitSolution> = ["a", "b", "c"];
  const and = (value.a & value.b) as 0 | 1;
  const output = (and ^ value.c) as 0 | 1;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-3">
        {rails.map((rail) => (
          <button
            key={rail}
            type="button"
            onClick={() => {
              playTap();
              onChange({ ...value, [rail]: value[rail] === 1 ? 0 : 1 });
            }}
            className={`rounded-2xl border px-4 py-6 text-left transition ${
              value[rail] === 1
                ? "border-cyan-300/60 bg-cyan-300/15"
                : "border-white/10 bg-white/5"
            }`}
          >
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Rail {rail}</div>
            <div className="mt-2 font-mono text-3xl text-white">{value[rail]}</div>
          </button>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-2xl border border-violet-300/30 bg-violet-400/10 p-4">
          <div className="text-xs uppercase tracking-[0.18em] text-violet-200">AND</div>
          <div className="mt-2 font-mono text-2xl">{and}</div>
        </div>
        <div className="rounded-2xl border border-violet-300/30 bg-violet-400/10 p-4">
          <div className="text-xs uppercase tracking-[0.18em] text-violet-200">XOR C</div>
          <div className="mt-2 font-mono text-2xl">{output}</div>
        </div>
        <div className="rounded-2xl border border-cyan-300/30 bg-cyan-300/10 p-4">
          <div className="text-xs uppercase tracking-[0.18em] text-cyan-200">Committed bit</div>
          <div className="mt-2 font-mono text-2xl">{target}</div>
        </div>
      </div>
    </div>
  );
}
