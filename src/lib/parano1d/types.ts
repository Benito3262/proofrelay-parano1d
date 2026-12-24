export const ABI_VERSION = 3;
export const INSTRUCTION_LIMIT = 16;
export const PERSISTENT_REGISTERS = 2;
export const SCRATCH_REGISTERS = 2;
export const FINAL_STAGE = 5;
export const STAGE_BOUNTY_MICRONOID = "4000000";
export const RELAY_FEE_MICRONOID = "120000";
export const GENESIS_HEAD =
  "0000000000000000000000000000000000000000000000000000000000000000";

export type PuzzleKind =
  | "circuit"
  | "hash-prefix"
  | "quantum"
  | "weave"
  | "seal";

export type RelicRarity = "pulse" | "flux" | "nova" | "singularity" | "genesis";

export type CircuitSolution = { a: 0 | 1; b: 0 | 1; c: 0 | 1 };
export type HashSolution = { nonce: string };
export type QuantumGate = "X0" | "X1" | "H0" | "H1" | "Z0" | "CNOT";
export type QuantumSolution = { gates: QuantumGate[] };
export type WeaveSolution = { picks: number[] };
export type SealSolution = { nonce: string };

export type StageSolution =
  | CircuitSolution
  | HashSolution
  | QuantumSolution
  | WeaveSolution
  | SealSolution;

export type StagePuzzle = {
  stage: number;
  kind: PuzzleKind;
  title: string;
  brief: string;
  predecessor: string;
  public: Record<string, string | number | boolean | string[] | number[]>;
};

export type ProofLink = {
  stage: number;
  solver: string;
  handle: string;
  predecessor: string;
  fingerprint: string;
  solutionDigest: string;
  verifiedAt: number;
  elapsedMs: number;
  relicId: string;
};

export type RelayRoom = {
  id: string;
  name: string;
  tagline: string;
  difficulty: "Initiate" | "Cipher" | "Singularity";
  rewardPool: string;
  stage: number;
  maxStage: number;
  chainHead: string;
  startedAt: number;
  solvers: string[];
  links: ProofLink[];
  status: "live" | "sealed";
  featured: boolean;
};

export type RelayRelic = {
  id: string;
  serial: string;
  collectionId: string;
  owner: string;
  handle: string;
  relayId: string;
  relayName: string;
  stage: number;
  rarity: RelicRarity;
  fingerprint: string;
  predecessor: string;
  mintedAt: number;
  metadataHash: string;
};

export type SolverRank = {
  address: string;
  handle: string;
  stages: number;
  relics: number;
  streak: number;
  bestMs: number;
  lastActive: number;
};

export type ActivityPoint = {
  hour: string;
  proofs: number;
  solvers: number;
};

export type GuestIdentity = {
  address: string;
  handle: string;
  secretHex: string;
  createdAt: number;
};

export type ProofSubmission = {
  relayId: string;
  stage: number;
  solver: string;
  handle: string;
  predecessor: string;
  solution: StageSolution;
  elapsedMs: number;
};

export type VerifyResult = {
  ok: boolean;
  reason?: string;
  fingerprint?: string;
  nextHead?: string;
  relic?: RelayRelic;
  room?: RelayRoom;
  program?: {
    stage: string;
    remaining: string;
  };
};
