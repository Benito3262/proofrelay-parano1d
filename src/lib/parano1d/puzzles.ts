import { domainHash, sha256Hex } from "./sha256";
import type {
  CircuitSolution,
  HashSolution,
  PuzzleKind,
  QuantumGate,
  QuantumSolution,
  SealSolution,
  StagePuzzle,
  StageSolution,
  WeaveSolution,
} from "./types";

const STAGE_META: Record<
  number,
  { kind: PuzzleKind; title: string; brief: string }
> = {
  1: {
    kind: "circuit",
    title: "Gate Lattice",
    brief: "Set the three input rails so the lattice collapses to the committed bit.",
  },
  2: {
    kind: "hash-prefix",
    title: "Prefix Hunt",
    brief: "Find a nonce whose digest opens with the required zero prefix.",
  },
  3: {
    kind: "quantum",
    title: "Gate Choir",
    brief: "Drive two qubits from |00⟩ onto the committed measurement.",
  },
  4: {
    kind: "weave",
    title: "Shard Weave",
    brief: "Choose three predecessor shards whose XOR equals the lock byte.",
  },
  5: {
    kind: "seal",
    title: "Chain Seal",
    brief: "Seal the relay with a deeper hash prefix bound to the live head.",
  },
};

type Complex = { re: number; im: number };

function bitFromHash(hash: string, offset: number): 0 | 1 {
  return (Number.parseInt(hash.slice(offset, offset + 1), 16) % 2) as 0 | 1;
}

export function circuitTarget(predecessor: string): 0 | 1 {
  return bitFromHash(domainHash("PRLYCIRC", predecessor), 0);
}

export function evaluateCircuit(solution: CircuitSolution): 0 | 1 {
  const and = (solution.a & solution.b) as 0 | 1;
  return (and ^ solution.c) as 0 | 1;
}

export function hashPrefix(kind: "hash-prefix" | "seal"): string {
  return kind === "seal" ? "0000" : "000";
}

export function digestNonce(predecessor: string, nonce: string): string {
  return sha256Hex(`${predecessor}:${nonce}`);
}

export function findNonce(
  predecessor: string,
  prefix: string,
  limit = 400000,
): string | null {
  for (let nonce = 0; nonce < limit; nonce += 1) {
    const candidate = String(nonce);
    if (digestNonce(predecessor, candidate).startsWith(prefix)) {
      return candidate;
    }
  }
  return null;
}

const GATES: QuantumGate[] = ["X0", "X1", "H0", "H1", "Z0", "CNOT"];

function zeroState(): Complex[] {
  return [
    { re: 1, im: 0 },
    { re: 0, im: 0 },
    { re: 0, im: 0 },
    { re: 0, im: 0 },
  ];
}

function applyGate(state: Complex[], gate: QuantumGate): Complex[] {
  const next = state.map((amp) => ({ ...amp }));
  const swap = (i: number, j: number) => {
    const tmp = next[i];
    next[i] = next[j];
    next[j] = tmp;
  };
  const h = (i: number, j: number) => {
    const a = next[i];
    const b = next[j];
    const inv = Math.SQRT1_2;
    next[i] = { re: (a.re + b.re) * inv, im: (a.im + b.im) * inv };
    next[j] = { re: (a.re - b.re) * inv, im: (a.im - b.im) * inv };
  };

  switch (gate) {
    case "X0":
      swap(0, 2);
      swap(1, 3);
      break;
    case "X1":
      swap(0, 1);
      swap(2, 3);
      break;
    case "H0":
      h(0, 2);
      h(1, 3);
      break;
    case "H1":
      h(0, 1);
      h(2, 3);
      break;
    case "Z0":
      next[2] = { re: -next[2].re, im: -next[2].im };
      next[3] = { re: -next[3].re, im: -next[3].im };
      break;
    case "CNOT":
      swap(2, 3);
      break;
  }
  return next;
}

export function simulateQuantum(gates: QuantumGate[]): number[] {
  let state = zeroState();
  for (const gate of gates) {
    if (!GATES.includes(gate)) {
      throw new Error(`Unknown gate ${gate}`);
    }
    state = applyGate(state, gate);
  }
  return state.map((amp) => amp.re * amp.re + amp.im * amp.im);
}

export function quantumTarget(predecessor: string): {
  basis: number;
  label: string;
  recipe: QuantumGate[];
} {
  const pick = Number.parseInt(domainHash("PRLYQBIT", predecessor).slice(0, 2), 16) % 3;
  const recipes: { basis: number; label: string; recipe: QuantumGate[] }[] = [
    { basis: 3, label: "|11⟩", recipe: ["X0", "X1"] },
    { basis: 1, label: "|01⟩", recipe: ["X1"] },
    { basis: 2, label: "|10⟩", recipe: ["X0"] },
  ];
  return recipes[pick];
}

export function weaveShards(predecessor: string): number[] {
  const digest = domainHash("PRLYWEAV", predecessor);
  return Array.from({ length: 6 }, (_, index) =>
    Number.parseInt(digest.slice(index * 2, index * 2 + 2), 16),
  );
}

export function weavePicks(predecessor: string): number[] {
  const digest = domainHash("PRLYLOCK", predecessor);
  const picks = new Set<number>();
  for (let cursor = 0; cursor + 1 < digest.length && picks.size < 3; cursor += 2) {
    picks.add(Number.parseInt(digest.slice(cursor, cursor + 2), 16) % 6);
  }
  for (let index = 0; index < 6 && picks.size < 3; index += 1) {
    picks.add(index);
  }
  return Array.from(picks).sort((a, b) => a - b);
}

export function weaveLock(predecessor: string): number {
  const shards = weaveShards(predecessor);
  return weavePicks(predecessor).reduce((acc, pick) => acc ^ shards[pick], 0);
}

export function weaveSolutionFor(predecessor: string): number[] {
  return weavePicks(predecessor);
}

export function buildPuzzle(stage: number, predecessor: string): StagePuzzle {
  const meta = STAGE_META[stage];
  if (!meta) {
    throw new Error(`Unknown stage ${stage}`);
  }

  if (meta.kind === "circuit") {
    return {
      stage,
      kind: meta.kind,
      title: meta.title,
      brief: meta.brief,
      predecessor,
      public: { target: circuitTarget(predecessor) },
    };
  }

  if (meta.kind === "hash-prefix" || meta.kind === "seal") {
    return {
      stage,
      kind: meta.kind,
      title: meta.title,
      brief: meta.brief,
      predecessor,
      public: { prefix: hashPrefix(meta.kind), maxNonce: 400000 },
    };
  }

  if (meta.kind === "quantum") {
    const target = quantumTarget(predecessor);
    return {
      stage,
      kind: meta.kind,
      title: meta.title,
      brief: meta.brief,
      predecessor,
      public: {
        targetBasis: target.basis,
        targetLabel: target.label,
        gates: GATES,
      },
    };
  }

  return {
    stage,
    kind: "weave",
    title: meta.title,
    brief: meta.brief,
    predecessor,
    public: {
      shards: weaveShards(predecessor),
      lock: weaveLock(predecessor),
    },
  };
}

function isCircuit(solution: StageSolution): solution is CircuitSolution {
  return (
    typeof solution === "object" &&
    solution !== null &&
    "a" in solution &&
    "b" in solution &&
    "c" in solution
  );
}

function isHash(solution: StageSolution): solution is HashSolution | SealSolution {
  return typeof solution === "object" && solution !== null && "nonce" in solution;
}

function isQuantum(solution: StageSolution): solution is QuantumSolution {
  return typeof solution === "object" && solution !== null && "gates" in solution;
}

function isWeave(solution: StageSolution): solution is WeaveSolution {
  return typeof solution === "object" && solution !== null && "picks" in solution;
}

export function verifyPuzzle(
  puzzle: StagePuzzle,
  solution: StageSolution,
): { ok: boolean; reason?: string; digest: string } {
  if (puzzle.kind === "circuit") {
    if (!isCircuit(solution)) {
      return { ok: false, reason: "Circuit rails are incomplete.", digest: "" };
    }
    const bits = [solution.a, solution.b, solution.c];
    if (bits.some((bit) => bit !== 0 && bit !== 1)) {
      return { ok: false, reason: "Circuit rails accept only 0 or 1.", digest: "" };
    }
    const output = evaluateCircuit(solution);
    const target = Number(puzzle.public.target);
    if (output !== target) {
      return { ok: false, reason: "Lattice output missed the committed bit.", digest: "" };
    }
    return {
      ok: true,
      digest: domainHash("PRLYSOL1", `${solution.a}${solution.b}${solution.c}`),
    };
  }

  if (puzzle.kind === "hash-prefix" || puzzle.kind === "seal") {
    if (!isHash(solution) || !/^[0-9]+$/.test(solution.nonce)) {
      return { ok: false, reason: "Nonce must be a decimal string.", digest: "" };
    }
    const prefix = String(puzzle.public.prefix);
    const digest = digestNonce(puzzle.predecessor, solution.nonce);
    if (!digest.startsWith(prefix)) {
      return { ok: false, reason: "Digest missed the required prefix.", digest };
    }
    return { ok: true, digest };
  }

  if (puzzle.kind === "quantum") {
    if (!isQuantum(solution) || solution.gates.length === 0 || solution.gates.length > 8) {
      return { ok: false, reason: "Submit between one and eight gates.", digest: "" };
    }
    const probs = simulateQuantum(solution.gates);
    const target = Number(puzzle.public.targetBasis);
    if (probs[target] < 0.99) {
      return { ok: false, reason: "Qubit measurement missed the committed basis.", digest: "" };
    }
    return {
      ok: true,
      digest: domainHash("PRLYSOL3", solution.gates.join(",")),
    };
  }

  if (!isWeave(solution) || solution.picks.length !== 3) {
    return { ok: false, reason: "Select exactly three shards.", digest: "" };
  }
  const shards = puzzle.public.shards as number[];
  const unique = new Set(solution.picks);
  if (unique.size !== 3 || solution.picks.some((pick) => pick < 0 || pick >= shards.length)) {
    return { ok: false, reason: "Shard picks must be distinct and in range.", digest: "" };
  }
  const mixed = solution.picks.reduce((acc, pick) => acc ^ shards[pick], 0);
  if (mixed !== Number(puzzle.public.lock)) {
    return { ok: false, reason: "Woven shards missed the lock byte.", digest: "" };
  }
  return {
    ok: true,
    digest: domainHash("PRLYSOL4", solution.picks.join(",")),
  };
}

export function suggestedCircuit(predecessor: string): CircuitSolution {
  const target = circuitTarget(predecessor);
  if (target === 1) return { a: 1, b: 1, c: 0 };
  return { a: 0, b: 0, c: 0 };
}
