"use client";

import { useState } from "react";
import { digestNonce, findNonce } from "@/lib/parano1d/puzzles";
import { playTap } from "@/lib/sound";

export function HashPuzzle({
  predecessor,
  prefix,
  nonce,
  onChange,
}: {
  predecessor: string;
  prefix: string;
  nonce: string;
  onChange: (nonce: string) => void;
}) {
  const [searching, setSearching] = useState(false);
  const digest = nonce ? digestNonce(predecessor, nonce) : "";
  const matched = digest.startsWith(prefix);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
        <div className="text-xs uppercase tracking-[0.18em] text-slate-400">Live head</div>
        <div className="mt-2 break-all font-mono text-xs text-cyan-100">{predecessor}</div>
      </div>
      <label className="block">
        <span className="text-xs uppercase tracking-[0.18em] text-slate-400">Nonce</span>
        <input
          value={nonce}
          onChange={(event) => onChange(event.target.value.replace(/[^\d]/g, ""))}
          className="mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 font-mono text-white outline-none focus:border-cyan-300/50"
          placeholder="Enter a decimal nonce"
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => {
            playTap();
            setSearching(true);
            window.setTimeout(() => {
              const found = findNonce(predecessor, prefix);
              if (found) onChange(found);
              setSearching(false);
            }, 180);
          }}
          className="rounded-full bg-violet-500 px-4 py-2 text-sm font-medium text-white"
        >
          {searching ? "Sweeping nonces…" : "Sweep nonce field"}
        </button>
        <div className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-300">
          Prefix {prefix}
        </div>
      </div>
      <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
        <div className="text-xs uppercase tracking-[0.18em] text-slate-400">Digest</div>
        <div className={`mt-2 break-all font-mono text-xs ${matched ? "text-cyan-200" : "text-slate-300"}`}>
          {digest || "Awaiting nonce"}
        </div>
      </div>
    </div>
  );
}
