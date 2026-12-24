"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Hexagon, Orbit, Shield, Trophy, UserRound } from "lucide-react";
import { useIdentity } from "./identity-provider";

const NAV = [
  { href: "/", label: "Arena", icon: Orbit },
  { href: "/relays", label: "Relays", icon: Hexagon },
  { href: "/relics", label: "Relics", icon: Shield },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/profile", label: "Profile", icon: UserRound },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { identity } = useIdentity();

  return (
    <div className="min-h-screen grid-fade">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070614]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-6">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/brand/logo-512x512.png"
              alt="ProofRelay"
              width={40}
              height={40}
              className="h-10 w-10 rounded-xl border border-cyan-300/30"
            />
            <div>
              <div className="text-sm font-semibold tracking-[0.22em] text-cyan-200">PROOFRELAY</div>
              <div className="text-[11px] uppercase tracking-[0.28em] text-violet-200/70">
                Relay the proof
              </div>
            </div>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition ${
                    active
                      ? "bg-violet-500/20 text-cyan-100"
                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <Link
            href="/profile"
            className="rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1.5 text-xs text-cyan-100"
          >
            {identity ? identity.handle : "Opening key…"}
          </Link>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-4 pb-3 md:hidden">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`whitespace-nowrap rounded-full px-3 py-1 text-xs ${
                pathname === item.href ? "bg-violet-500/25 text-white" : "text-slate-300"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <motion.main
        key={pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 md:py-8"
      >
        {children}
      </motion.main>
    </div>
  );
}
