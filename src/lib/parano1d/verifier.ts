import { compileProofRelayProgram, executeAbi3 } from "./abi3";
import { isRelayAddress } from "./identity";
import { buildPuzzle, verifyPuzzle } from "./puzzles";
import { domainHash } from "./sha256";
import {
  FINAL_STAGE,
  RELAY_FEE_MICRONOID,
  STAGE_BOUNTY_MICRONOID,
  type ProofSubmission,
  type RelayRelic,
  type RelicRarity,
  type VerifyResult,
} from "./types";

const PROGRAM = compileProofRelayProgram(BigInt(FINAL_STAGE), BigInt(STAGE_BOUNTY_MICRONOID));

export function proofFingerprint(input: {
  predecessor: string;
  stage: number;
  solver: string;
  solutionDigest: string;
}): string {
  return domainHash(
    "PRLYPROOF",
    `${input.predecessor}:${input.stage}:${input.solver}:${input.solutionDigest}`,
  );
}

export function rarityFor(stage: number, elapsedMs: number): RelicRarity {
  if (stage === 5 && elapsedMs < 45000) return "genesis";
  if (stage === 5) return "singularity";
  if (stage >= 4) return "nova";
  if (stage >= 2) return "flux";
  return "pulse";
}

export function mintRelic(input: {
  owner: string;
  handle: string;
  relayId: string;
  relayName: string;
  stage: number;
  fingerprint: string;
  predecessor: string;
  elapsedMs: number;
  serial: number;
}): RelayRelic {
  const metadataHash = domainHash(
    "PRLYMETA",
    `${input.relayId}:${input.stage}:${input.fingerprint}:${input.owner}`,
  );
  return {
    id: `relic-${input.relayId}-${input.stage}-${input.serial}`,
    serial: String(input.serial),
    collectionId: "relay-relics",
    owner: input.owner,
    handle: input.handle,
    relayId: input.relayId,
    relayName: input.relayName,
    stage: input.stage,
    rarity: rarityFor(input.stage, input.elapsedMs),
    fingerprint: input.fingerprint,
    predecessor: input.predecessor,
    mintedAt: Date.now(),
    metadataHash,
  };
}

export function applyRelayCall(input: {
  stage: number;
  remaining: bigint;
  terminal: boolean;
}): { stage: bigint; remaining: bigint } {
  const payout = input.terminal ? 0n : BigInt(STAGE_BOUNTY_MICRONOID);
  const fee = BigInt(RELAY_FEE_MICRONOID);
  const retained = input.terminal ? 0n : input.remaining - payout - fee;
  const next = executeAbi3(
    PROGRAM,
    { state0: BigInt(input.stage), state1: input.remaining },
    {
      height: 280000n,
      fee,
      payout,
      retained,
      input_amount: input.remaining,
      before_deadline: true,
      terminal: input.terminal,
      has_payout: !input.terminal,
    },
  );
  return { stage: next.state0, remaining: next.state1 };
}

export function verifySubmission(
  submission: ProofSubmission,
  expected: {
    stage: number;
    chainHead: string;
    remaining: bigint;
    status: "live" | "sealed";
  },
): VerifyResult {
  if (expected.status !== "live") {
    return { ok: false, reason: "This relay is already sealed." };
  }
  if (!isRelayAddress(submission.solver)) {
    return { ok: false, reason: "Solver address is not a canonical o1 identity." };
  }
  if (submission.stage !== expected.stage + 1) {
    return { ok: false, reason: "Proof stage does not match the live baton." };
  }
  if (submission.predecessor !== expected.chainHead) {
    return { ok: false, reason: "Predecessor link does not match the live chain head." };
  }

  const puzzle = buildPuzzle(submission.stage, submission.predecessor);
  const puzzleResult = verifyPuzzle(puzzle, submission.solution);
  if (!puzzleResult.ok) {
    return { ok: false, reason: puzzleResult.reason };
  }

  const fingerprint = proofFingerprint({
    predecessor: submission.predecessor,
    stage: submission.stage,
    solver: submission.solver,
    solutionDigest: puzzleResult.digest,
  });

  try {
    const advanced = applyRelayCall({
      stage: expected.stage,
      remaining: expected.remaining,
      terminal: false,
    });
    if (advanced.stage !== BigInt(submission.stage)) {
      return { ok: false, reason: "ABI 3 stage counter rejected the call." };
    }
    return {
      ok: true,
      fingerprint,
      nextHead: fingerprint,
      program: {
        stage: advanced.stage.toString(),
        remaining: advanced.remaining.toString(),
      },
    };
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof Error ? error.message : "ABI 3 execution failed.",
    };
  }
}

export function compiledRelayProgram() {
  return PROGRAM;
}
