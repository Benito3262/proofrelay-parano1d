import { compileProofRelayProgram, executeAbi3 } from "./abi3";
import { buildPuzzle, findNonce, hashPrefix, quantumTarget, suggestedCircuit, verifyPuzzle, weaveSolutionFor } from "./puzzles";
import { GENESIS_HEAD } from "./types";
import { verifySubmission } from "./verifier";
import { deriveAddress } from "./identity";

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

const program = compileProofRelayProgram(5n, 4000000n);
assert(program.length === 16, "program must pad to 16 instructions");

const continued = executeAbi3(
  program,
  { state0: 0n, state1: 25000000n },
  {
    height: 1n,
    fee: 120000n,
    payout: 4000000n,
    retained: 20880000n,
    input_amount: 25000000n,
    before_deadline: true,
    terminal: false,
    has_payout: true,
  },
);
assert(continued.state0 === 1n, "stage should increment");
assert(continued.state1 === 20880000n, "remaining should debit bounty and fee");

let head = GENESIS_HEAD;
const solver = deriveAddress("self-check");
for (let stage = 1; stage <= 5; stage += 1) {
  const puzzle = buildPuzzle(stage, head);
  const solution =
    puzzle.kind === "circuit"
      ? suggestedCircuit(head)
      : puzzle.kind === "quantum"
        ? { gates: quantumTarget(head).recipe }
        : puzzle.kind === "weave"
          ? { picks: weaveSolutionFor(head) }
          : { nonce: findNonce(head, hashPrefix(puzzle.kind === "seal" ? "seal" : "hash-prefix")) ?? "" };
  const checked = verifyPuzzle(puzzle, solution);
  assert(checked.ok, `stage ${stage} puzzle failed: ${checked.reason}`);
  const verdict = verifySubmission(
    {
      relayId: "self-check",
      stage,
      solver,
      handle: "Check",
      predecessor: head,
      solution,
      elapsedMs: 1200,
    },
    { stage: stage - 1, chainHead: head, remaining: 25000000n - BigInt(stage - 1) * 4120000n, status: "live" },
  );
  assert(verdict.ok, `stage ${stage} submission failed: ${verdict.reason}`);
  head = verdict.fingerprint ?? head;
}

console.log("ProofRelay self-check passed");
