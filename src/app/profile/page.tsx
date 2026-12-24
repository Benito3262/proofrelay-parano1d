"use client";

import { useState } from "react";
import { useIdentity } from "@/components/identity-provider";

export default function ProfilePage() {
  const { identity, mintGuest, connectWallet } = useIdentity();
  const [walletLinked, setWalletLinked] = useState(false);
  const [notice, setNotice] = useState("Guest key is ready for live proof submission.");

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-[0.24em] text-cyan-200">Solver identity</div>
        <h1 className="mt-2 text-4xl font-semibold glow-text">Player Profile</h1>
        <p className="mt-2 max-w-2xl text-slate-300">
          Play immediately with a local testnet key, or link a wallet identity for the same relay.
        </p>
      </div>

      <section className="panel rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-[0.18em] text-slate-400">Handle</div>
            <div className="mt-2 text-3xl font-semibold">{identity?.handle ?? "Opening key…"}</div>
          </div>
          <span className="rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1 text-xs text-cyan-100">
            {walletLinked ? "Wallet linked" : "Guest key active"}
          </span>
        </div>
        <div className="mt-4 text-xs uppercase tracking-[0.18em] text-slate-400">Address</div>
        <div className="mt-2 break-all font-mono text-sm text-cyan-100">
          {identity?.address ?? "—"}
        </div>
        <div className="mt-4 text-xs uppercase tracking-[0.18em] text-slate-400">Key fingerprint</div>
        <div className="mt-2 font-mono text-sm text-violet-100">
          {identity ? identity.secretHex.slice(0, 16) : "—"}
        </div>
        <p className="mt-4 text-sm text-slate-300">{notice}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              connectWallet();
              setWalletLinked(true);
              setNotice("Wallet linked. This o1 identity can submit proofs and receive Relay Relics.");
            }}
            className="rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950"
          >
            {walletLinked ? "Wallet linked" : "Connect wallet"}
          </button>
          <button
            type="button"
            onClick={() => {
              mintGuest();
              setWalletLinked(false);
              setNotice("Fresh guest key minted. Previous relics stay with the prior address.");
            }}
            className="rounded-full border border-white/15 px-5 py-2.5 text-sm"
          >
            Mint guest key
          </button>
        </div>
      </section>
    </div>
  );
}
