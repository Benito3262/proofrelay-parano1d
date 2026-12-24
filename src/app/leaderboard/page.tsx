"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ActivityPoint, SolverRank } from "@/lib/parano1d/types";

export default function LeaderboardPage() {
  const [ranks, setRanks] = useState<SolverRank[]>([]);
  const [activity, setActivity] = useState<ActivityPoint[]>([]);

  useEffect(() => {
    let active = true;
    void fetch("/api/relay/leaderboard", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { ranks: SolverRank[]; activity: ActivityPoint[] }) => {
        if (!active) return;
        setRanks(data.ranks);
        setActivity(data.activity);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-[0.24em] text-cyan-200">Live standings</div>
        <h1 className="mt-2 text-4xl font-semibold glow-text">Leaderboard</h1>
        <p className="mt-2 max-w-2xl text-slate-300">
          Ranked by stages relayed, then by the fastest verified proof.
        </p>
      </div>

      <section className="panel rounded-3xl p-5">
        <h2 className="text-sm font-semibold tracking-[0.18em] text-cyan-100">PROOF VELOCITY</h2>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={activity}>
              <defs>
                <linearGradient id="proofs" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cff" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#8b5cff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" />
              <XAxis dataKey="hour" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip
                contentStyle={{ background: "#100e28", border: "1px solid rgba(139,92,255,0.3)" }}
              />
              <Area type="monotone" dataKey="proofs" stroke="#67e8f9" fill="url(#proofs)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="panel overflow-hidden rounded-3xl">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/5 text-xs uppercase tracking-[0.16em] text-slate-400">
            <tr>
              <th className="px-4 py-3">Rank</th>
              <th className="px-4 py-3">Solver</th>
              <th className="px-4 py-3">Stages</th>
              <th className="px-4 py-3">Relics</th>
              <th className="px-4 py-3">Streak</th>
              <th className="px-4 py-3">Best proof</th>
            </tr>
          </thead>
          <tbody>
            {ranks.map((rank, index) => (
              <tr key={rank.address} className="border-t border-white/10">
                <td className="px-4 py-3 text-cyan-200">{index + 1}</td>
                <td className="px-4 py-3">
                  <div className="font-medium">{rank.handle}</div>
                  <div className="font-mono text-[11px] text-slate-500">{rank.address}</div>
                </td>
                <td className="px-4 py-3">{rank.stages}</td>
                <td className="px-4 py-3">{rank.relics}</td>
                <td className="px-4 py-3">{rank.streak}</td>
                <td className="px-4 py-3">{(rank.bestMs / 1000).toFixed(1)}s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
