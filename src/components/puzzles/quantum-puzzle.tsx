"use client";

import { simulateQuantum } from "@/lib/parano1d/puzzles";
import type { QuantumGate } from "@/lib/parano1d/types";
import { playTap } from "@/lib/sound";

const LABELS = ["|00⟩", "|01⟩", "|10⟩", "|11⟩"];

export function QuantumPuzzle({
  targetLabel,
  gates,
  onChange,
}: {
  targetLabel: string;
  gates: QuantumGate[];
  onChange: (gates: QuantumGate[]) => void;
}) {
  const palette: QuantumGate[] = ["X0", "X1", "H0", "H1", "Z0", "CNOT"];
  const probs = simulateQuantum(gates);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {palette.map((gate) => (
          <button
            key={gate}
            type="button"
            onClick={() => {
              playTap();
              if (gates.length < 8) onChange([...gates, gate]);
            }}
            className="rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1.5 font-mono text-sm text-cyan-100"
          >
            {gate}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onChange([])}
          className="rounded-full border border-white/10 px-3 py-1.5 text-sm text-slate-300"
        >
          Reset choir
        </button>
      </div>
      <div className="rounded-2xl border border-white/10 bg-black/20 p-4 font-mono text-sm text-violet-100">
        {gates.length ? gates.join(" → ") : "Start from |00⟩"}
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        {probs.map((prob, index) => (
          <div key={LABELS[index]} className="rounded-2xl border border-white/10 bg-white/5 p-3">
            <div className="text-xs text-slate-400">{LABELS[index]}</div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-violet-400 to-cyan-300"
                style={{ width: `${Math.round(prob * 100)}%` }}
              />
            </div>
            <div className="mt-2 font-mono text-sm">{prob.toFixed(2)}</div>
          </div>
        ))}
      </div>
      <div className="text-sm text-cyan-100">Committed measurement {targetLabel}</div>
    </div>
  );
}
