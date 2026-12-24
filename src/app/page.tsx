import { Suspense } from "react";
import { ArenaBoard } from "@/components/arena-board";

export default function ArenaPage() {
  return (
    <Suspense fallback={<div className="panel rounded-3xl p-8 text-slate-300">Loading arena…</div>}>
      <ArenaBoard />
    </Suspense>
  );
}
