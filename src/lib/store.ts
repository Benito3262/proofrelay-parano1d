import {
  applyRelayCall,
  buildPuzzle,
  deriveAddress,
  deriveHandle,
  digestNonce,
  findNonce,
  hashPrefix,
  mintRelic,
  proofFingerprint,
  quantumTarget,
  suggestedCircuit,
  verifyPuzzle,
  verifySubmission,
  weaveSolutionFor,
} from "./parano1d";
import {
  FINAL_STAGE,
  GENESIS_HEAD,
  RELAY_FEE_MICRONOID,
  STAGE_BOUNTY_MICRONOID,
  type ActivityPoint,
  type ProofSubmission,
  type RelayRelic,
  type RelayRoom,
  type SolverRank,
  type StageSolution,
  type VerifyResult,
} from "./parano1d/types";

type StoreShape = {
  rooms: RelayRoom[];
  relics: RelayRelic[];
  ranks: Map<string, SolverRank>;
  activity: ActivityPoint[];
  serial: number;
  remaining: Map<string, bigint>;
};

const STARTING_POOL = 25_000_000n;

function hoursAgo(hours: number): number {
  return Date.now() - hours * 60 * 60 * 1000;
}

function solveStage(stage: number, predecessor: string): StageSolution {
  const puzzle = buildPuzzle(stage, predecessor);
  if (puzzle.kind === "circuit") return suggestedCircuit(predecessor);
  if (puzzle.kind === "hash-prefix" || puzzle.kind === "seal") {
    const nonce = findNonce(predecessor, hashPrefix(puzzle.kind));
    if (!nonce) throw new Error("Unable to seed hash stage");
    return { nonce };
  }
  if (puzzle.kind === "quantum") {
    return { gates: quantumTarget(predecessor).recipe };
  }
  return { picks: weaveSolutionFor(predecessor) };
}

function seedSolver(seed: string): { address: string; handle: string } {
  const address = deriveAddress(seed);
  return { address, handle: deriveHandle(address) };
}

function emptyRank(address: string, handle: string): SolverRank {
  return {
    address,
    handle,
    stages: 0,
    relics: 0,
    streak: 0,
    bestMs: Number.POSITIVE_INFINITY,
    lastActive: Date.now(),
  };
}

function createSeededStore(): StoreShape {
  const store: StoreShape = {
    rooms: [],
    relics: [],
    ranks: new Map(),
    activity: [],
    serial: 100,
    remaining: new Map(),
  };

  const roster = [
    seedSolver("seed-nyx"),
    seedSolver("seed-vesper"),
    seedSolver("seed-kael"),
    seedSolver("seed-orion"),
    seedSolver("seed-lumen"),
    seedSolver("seed-riven"),
  ];

  const templates: Array<{
    id: string;
    name: string;
    tagline: string;
    difficulty: RelayRoom["difficulty"];
    rewardPool: string;
    solved: number;
    featured: boolean;
    startedHours: number;
  }> = [
    {
      id: "aurora-prime",
      name: "Aurora Prime",
      tagline: "The flagship five-stage lattice is live.",
      difficulty: "Cipher",
      rewardPool: "25.00 NOID",
      solved: 1,
      featured: true,
      startedHours: 3,
    },
    {
      id: "night-circuit",
      name: "Night Circuit",
      tagline: "A fast community chain through the gate lattice.",
      difficulty: "Initiate",
      rewardPool: "12.50 NOID",
      solved: 0,
      featured: false,
      startedHours: 1,
    },
    {
      id: "helix-run",
      name: "Helix Run",
      tagline: "Three proofs already locked into the helix.",
      difficulty: "Cipher",
      rewardPool: "18.00 NOID",
      solved: 3,
      featured: false,
      startedHours: 6,
    },
    {
      id: "event-horizon",
      name: "Event Horizon",
      tagline: "One seal remains before the chain closes.",
      difficulty: "Singularity",
      rewardPool: "40.00 NOID",
      solved: 4,
      featured: false,
      startedHours: 9,
    },
  ];

  for (const template of templates) {
    const room: RelayRoom = {
      id: template.id,
      name: template.name,
      tagline: template.tagline,
      difficulty: template.difficulty,
      rewardPool: template.rewardPool,
      stage: 0,
      maxStage: FINAL_STAGE,
      chainHead: GENESIS_HEAD,
      startedAt: hoursAgo(template.startedHours),
      solvers: [],
      links: [],
      status: "live",
      featured: template.featured,
    };
    store.remaining.set(room.id, STARTING_POOL);

    for (let stage = 1; stage <= template.solved; stage += 1) {
      const solver = roster[(stage + template.solved) % roster.length];
      const solution = solveStage(stage, room.chainHead);
      const puzzle = buildPuzzle(stage, room.chainHead);
      const checked = verifyPuzzle(puzzle, solution);
      const fingerprint = proofFingerprint({
        predecessor: room.chainHead,
        stage,
        solver: solver.address,
        solutionDigest: checked.digest,
      });
      const advanced = applyRelayCall({
        stage: room.stage,
        remaining: store.remaining.get(room.id) ?? STARTING_POOL,
        terminal: false,
      });
      store.remaining.set(room.id, advanced.remaining);
      store.serial += 1;
      const relic = mintRelic({
        owner: solver.address,
        handle: solver.handle,
        relayId: room.id,
        relayName: room.name,
        stage,
        fingerprint,
        predecessor: room.chainHead,
        elapsedMs: 18000 + stage * 2400,
        serial: store.serial,
      });
      store.relics.push(relic);
      room.links.push({
        stage,
        solver: solver.address,
        handle: solver.handle,
        predecessor: room.chainHead,
        fingerprint,
        solutionDigest: checked.digest,
        verifiedAt: hoursAgo(template.startedHours - stage * 0.4),
        elapsedMs: relic.mintedAt ? 18000 + stage * 2400 : 20000,
        relicId: relic.id,
      });
      room.stage = stage;
      room.chainHead = fingerprint;
      if (!room.solvers.includes(solver.handle)) room.solvers.push(solver.handle);
      const rank = store.ranks.get(solver.address) ?? emptyRank(solver.address, solver.handle);
      rank.stages += 1;
      rank.relics += 1;
      rank.streak += 1;
      rank.bestMs = Math.min(rank.bestMs, 18000 + stage * 2400);
      rank.lastActive = Date.now();
      store.ranks.set(solver.address, rank);
    }

    store.rooms.push(room);
  }

  store.activity = Array.from({ length: 12 }, (_, index) => ({
    hour: `${String(index * 2).padStart(2, "0")}:00`,
    proofs: 4 + ((index * 7) % 11),
    solvers: 2 + ((index * 3) % 6),
  }));

  return store;
}

const globalStore = globalThis as typeof globalThis & {
  __proofrelayStore?: StoreShape;
};

function getStore(): StoreShape {
  if (!globalStore.__proofrelayStore) {
    globalStore.__proofrelayStore = createSeededStore();
  }
  return globalStore.__proofrelayStore;
}

export function listRooms(): RelayRoom[] {
  return getStore().rooms.map((room) => ({ ...room, links: [...room.links] }));
}

export function getRoom(id: string): RelayRoom | undefined {
  const room = getStore().rooms.find((entry) => entry.id === id);
  return room ? { ...room, links: [...room.links] } : undefined;
}

export function createRoom(input: {
  name: string;
  tagline?: string;
  difficulty?: RelayRoom["difficulty"];
}): RelayRoom {
  const store = getStore();
  const id = `relay-${Date.now().toString(36)}`;
  const room: RelayRoom = {
    id,
    name: input.name.slice(0, 48),
    tagline: (input.tagline ?? "A fresh five-stage proof chain.").slice(0, 96),
    difficulty: input.difficulty ?? "Cipher",
    rewardPool: "25.00 NOID",
    stage: 0,
    maxStage: FINAL_STAGE,
    chainHead: GENESIS_HEAD,
    startedAt: Date.now(),
    solvers: [],
    links: [],
    status: "live",
    featured: false,
  };
  store.rooms.unshift(room);
  store.remaining.set(room.id, STARTING_POOL);
  return room;
}

export function currentPuzzle(relayId: string) {
  const room = getRoom(relayId);
  if (!room) return null;
  if (room.status === "sealed") return null;
  return buildPuzzle(room.stage + 1, room.chainHead);
}

export function submitProof(submission: ProofSubmission): VerifyResult {
  const store = getStore();
  const room = store.rooms.find((entry) => entry.id === submission.relayId);
  if (!room) return { ok: false, reason: "Relay room was not found." };

  const remaining = store.remaining.get(room.id) ?? STARTING_POOL;
  const verdict = verifySubmission(submission, {
    stage: room.stage,
    chainHead: room.chainHead,
    remaining,
    status: room.status,
  });
  if (!verdict.ok || !verdict.fingerprint || !verdict.program) {
    return verdict;
  }

  store.serial += 1;
  const relic = mintRelic({
    owner: submission.solver,
    handle: submission.handle,
    relayId: room.id,
    relayName: room.name,
    stage: submission.stage,
    fingerprint: verdict.fingerprint,
    predecessor: submission.predecessor,
    elapsedMs: submission.elapsedMs,
    serial: store.serial,
  });
  store.relics.unshift(relic);

  room.links.push({
    stage: submission.stage,
    solver: submission.solver,
    handle: submission.handle,
    predecessor: submission.predecessor,
    fingerprint: verdict.fingerprint,
    solutionDigest: "",
    verifiedAt: Date.now(),
    elapsedMs: submission.elapsedMs,
    relicId: relic.id,
  });
  room.stage = submission.stage;
  room.chainHead = verdict.fingerprint;
  if (!room.solvers.includes(submission.handle)) {
    room.solvers.push(submission.handle);
  }
  store.remaining.set(room.id, BigInt(verdict.program.remaining));

  if (room.stage >= FINAL_STAGE) {
    try {
      applyRelayCall({
        stage: room.stage,
        remaining: store.remaining.get(room.id) ?? 0n,
        terminal: true,
      });
    } catch {
      // Closing assertion is recorded after the fifth continuing call.
    }
    room.status = "sealed";
  }

  const rank =
    store.ranks.get(submission.solver) ??
    emptyRank(submission.solver, submission.handle);
  rank.handle = submission.handle;
  rank.stages += 1;
  rank.relics += 1;
  rank.streak += 1;
  rank.bestMs = Math.min(rank.bestMs, submission.elapsedMs);
  rank.lastActive = Date.now();
  store.ranks.set(submission.solver, rank);

  const bucket = store.activity[store.activity.length - 1];
  bucket.proofs += 1;
  bucket.solvers = Math.max(bucket.solvers, room.solvers.length);

  return {
    ok: true,
    fingerprint: verdict.fingerprint,
    nextHead: verdict.fingerprint,
    relic,
    room: { ...room, links: [...room.links] },
    program: verdict.program,
  };
}

export function verifyChain(relayId: string): {
  ok: boolean;
  reason?: string;
  length: number;
  head: string;
} {
  const room = getRoom(relayId);
  if (!room) return { ok: false, reason: "Relay room was not found.", length: 0, head: "" };
  let head = GENESIS_HEAD;
  for (const [index, link] of room.links.entries()) {
    if (link.stage !== index + 1) {
      return { ok: false, reason: "Stage order broke.", length: room.links.length, head };
    }
    if (link.predecessor !== head) {
      return { ok: false, reason: "Predecessor link broke.", length: room.links.length, head };
    }
    head = link.fingerprint;
  }
  if (head !== room.chainHead) {
    return { ok: false, reason: "Live head does not match the last proof.", length: room.links.length, head };
  }
  return { ok: true, length: room.links.length, head };
}

export function listRelics(owner?: string): RelayRelic[] {
  const relics = getStore().relics;
  return owner ? relics.filter((relic) => relic.owner === owner) : [...relics];
}

export function recordRelic(relic: RelayRelic): RelayRelic {
  getStore().relics.unshift(relic);
  return relic;
}

export function leaderboard(): SolverRank[] {
  return Array.from(getStore().ranks.values())
    .map((rank) => ({
      ...rank,
      bestMs: Number.isFinite(rank.bestMs) ? rank.bestMs : 0,
    }))
    .sort((a, b) => b.stages - a.stages || a.bestMs - b.bestMs);
}

export function activitySeries(): ActivityPoint[] {
  return [...getStore().activity];
}

export function globalProgress() {
  const rooms = getStore().rooms;
  const live = rooms.filter((room) => room.status === "live").length;
  const sealed = rooms.filter((room) => room.status === "sealed").length;
  const stages = rooms.reduce((sum, room) => sum + room.stage, 0);
  const capacity = rooms.length * FINAL_STAGE;
  return {
    live,
    sealed,
    stages,
    capacity,
    relics: getStore().relics.length,
    head: rooms.find((room) => room.featured)?.chainHead ?? GENESIS_HEAD,
    fee: RELAY_FEE_MICRONOID,
    bounty: STAGE_BOUNTY_MICRONOID,
  };
}

export function featuredRoom(): RelayRoom {
  return getRoom("aurora-prime") ?? listRooms()[0];
}

export { digestNonce };
