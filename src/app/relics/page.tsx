"use client";

import { useEffect, useState } from "react";
import { useIdentity } from "@/components/identity-provider";
import type { RelayRelic } from "@/lib/parano1d/types";

const RARITY_TONE: Record<RelayRelic["rarity"], string> = {
  pulse: "from-slate-400 to-cyan-300",
  flux: "from-violet-400 to-cyan-300",
  nova: "from-fuchsia-400 to-violet-300",
  singularity: "from-amber-300 to-cyan-300",
  genesis: "from-white to-cyan-200",
};

export default function RelicsPage() {
  const { identity } = useIdentity();
  const [relics, setRelics] = useState<RelayRelic[]>([]);
  const [mineOnly, setMineOnly] = useState(false);
  const [exported, setExported] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const owner = mineOnly && identity ? `?owner=${identity.address}` : "";
    void fetch(`/api/relay/relics${owner}`, { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { relics: RelayRelic[] }) => {
        if (active) setRelics(data.relics);
      });
    return () => {
      active = false;
    };
  }, [mineOnly, identity]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.24em] text-cyan-200">On-chain badges</div>
          <h1 className="mt-2 text-4xl font-semibold glow-text">Relay Relics</h1>
          <p className="mt-2 max-w-2xl text-slate-300">
            Each sealed stage mints a relic bound to the proof fingerprint and predecessor link.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMineOnly((value) => !value)}
          className="rounded-full border border-white/15 px-4 py-2 text-sm"
        >
          {mineOnly ? "Show every relic" : "Show my relics"}
        </button>
      </div>

      {relics.length === 0 ? (
        <div className="panel rounded-3xl p-8 text-slate-300">
          {mineOnly
            ? "No Relay Relics are bound to this identity yet. Seal a stage in the Arena to mint the first badge."
            : "No Relay Relics have been minted on this chain yet."}
        </div>
      ) : (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {relics.map((relic) => (
          <article key={relic.id} className="panel overflow-hidden rounded-3xl">
            <div className={`h-28 bg-gradient-to-br ${RARITY_TONE[relic.rarity]} opacity-80`} />
            <div className="p-5">
              <div className="flex items-center justify-between">
                <div className="text-xs uppercase tracking-[0.18em] text-cyan-200">{relic.rarity}</div>
                <div className="font-mono text-xs text-slate-400">#{relic.serial}</div>
              </div>
              <h2 className="mt-2 text-xl font-semibold">
                {relic.relayName} · Stage {relic.stage}
              </h2>
              <p className="mt-1 text-sm text-slate-300">{relic.handle}</p>
              <div className="mt-3 break-all font-mono text-[11px] text-cyan-100">
                {relic.fingerprint}
              </div>
              <button
                type="button"
                onClick={async () => {
                  const card = JSON.stringify(relic, null, 2);
                  await navigator.clipboard.writeText(card);
                  setExported(relic.id);
                }}
                className="mt-4 rounded-full border border-white/15 px-4 py-2 text-sm"
              >
                {exported === relic.id ? "Proof card copied" : "Export proof card"}
              </button>
            </div>
          </article>
        ))}
      </div>
      )}
    </div>
  );
}
