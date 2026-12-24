"use client";

import { motion } from "framer-motion";
import type { ProofLink } from "@/lib/parano1d/types";

export function ChainLinks({
  links,
  liveStage,
}: {
  links: ProofLink[];
  liveStage: number;
}) {
  const slots = [1, 2, 3, 4, 5];
  return (
    <div className="panel rounded-3xl p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-[0.18em] text-cyan-100">PROOF CHAIN</h2>
        <span className="text-xs text-slate-400">{links.length}/5 links sealed</span>
      </div>
      <div className="flex flex-col gap-3 md:flex-row md:items-stretch">
        {slots.map((stage, index) => {
          const link = links.find((entry) => entry.stage === stage);
          const active = liveStage === stage;
          return (
            <div key={stage} className="flex flex-1 items-center gap-3">
              <motion.div
                animate={active ? { scale: [1, 1.03, 1] } : { scale: 1 }}
                transition={{ repeat: active ? Infinity : 0, duration: 1.8 }}
                className={`min-h-28 flex-1 rounded-2xl border p-3 ${
                  link
                    ? "border-cyan-300/40 bg-cyan-300/10"
                    : active
                      ? "border-violet-300/50 bg-violet-400/10"
                      : "border-white/10 bg-white/5"
                }`}
              >
                <div className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                  Stage {stage}
                </div>
                <div className="mt-2 text-sm font-medium text-white">
                  {link ? link.handle : active ? "Baton open" : "Awaiting link"}
                </div>
                <div className="mt-2 truncate font-mono text-[11px] text-cyan-200/80">
                  {link ? link.fingerprint.slice(0, 18) : "············"}
                </div>
              </motion.div>
              {index < slots.length - 1 ? (
                <div className="hidden h-px w-6 bg-gradient-to-r from-violet-400 to-cyan-300 md:block" />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
