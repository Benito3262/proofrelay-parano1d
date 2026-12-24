import {
  ABI_VERSION,
  INSTRUCTION_LIMIT,
  PERSISTENT_REGISTERS,
} from "./types";

export type Opcode =
  | "keep"
  | "move"
  | "add"
  | "subtract"
  | "min"
  | "max"
  | "less_than"
  | "equal"
  | "assert_equal"
  | "assert_less_or_equal";

export type Register = "state0" | "state1" | "scratch0" | "scratch1";

export type Operand =
  | Register
  | "immediate"
  | "zero"
  | "one"
  | "height"
  | "fee"
  | "payout"
  | "retained"
  | "input_amount";

export type PredicateSource =
  | "always"
  | "before_deadline"
  | "terminal"
  | "has_payout"
  | "scratch0"
  | "scratch1";

export type Instruction = {
  opcode: Opcode;
  destination: Register;
  left: Operand;
  right: Operand;
  predicate: { source: PredicateSource; inverted: boolean };
  immediate: string;
};

export type Abi3Context = {
  height: bigint;
  fee: bigint;
  payout: bigint;
  retained: bigint;
  input_amount: bigint;
  before_deadline: boolean;
  terminal: boolean;
  has_payout: boolean;
};

export type Abi3State = {
  state0: bigint;
  state1: bigint;
};

const U64_MAX = 2n ** 64n - 1n;

function asU64(value: bigint, label: string): bigint {
  if (value < 0n || value > U64_MAX) {
    throw new Error(`${label} is outside u64`);
  }
  return value;
}

function parseImmediate(value: string): bigint {
  if (!/^(0|[1-9][0-9]*)$/.test(value)) {
    throw new Error(`Immediate ${value} is not a canonical u64 string`);
  }
  return asU64(BigInt(value), "immediate");
}

export function padProgram(program: Instruction[]): Instruction[] {
  if (program.length > INSTRUCTION_LIMIT) {
    throw new Error(`ABI ${ABI_VERSION} allows ${INSTRUCTION_LIMIT} instructions`);
  }
  const padded = [...program];
  while (padded.length < INSTRUCTION_LIMIT) {
    padded.push({
      opcode: "keep",
      destination: "state0",
      left: "zero",
      right: "zero",
      predicate: { source: "always", inverted: false },
      immediate: "0",
    });
  }
  return padded;
}

function readOperand(
  operand: Operand,
  immediate: string,
  state: Abi3State,
  scratch: { scratch0: bigint; scratch1: bigint },
  context: Abi3Context,
): bigint {
  switch (operand) {
    case "state0":
      return state.state0;
    case "state1":
      return state.state1;
    case "scratch0":
      return scratch.scratch0;
    case "scratch1":
      return scratch.scratch1;
    case "immediate":
      return parseImmediate(immediate);
    case "zero":
      return 0n;
    case "one":
      return 1n;
    case "height":
      return context.height;
    case "fee":
      return context.fee;
    case "payout":
      return context.payout;
    case "retained":
      return context.retained;
    case "input_amount":
      return context.input_amount;
    default:
      throw new Error(`Unknown operand ${operand}`);
  }
}

function predicateHolds(
  instruction: Instruction,
  scratch: { scratch0: bigint; scratch1: bigint },
  context: Abi3Context,
): boolean {
  let value = false;
  switch (instruction.predicate.source) {
    case "always":
      value = true;
      break;
    case "before_deadline":
      value = context.before_deadline;
      break;
    case "terminal":
      value = context.terminal;
      break;
    case "has_payout":
      value = context.has_payout;
      break;
    case "scratch0":
      if (scratch.scratch0 !== 0n && scratch.scratch0 !== 1n) {
        throw new Error("scratch0 is not Boolean");
      }
      value = scratch.scratch0 === 1n;
      break;
    case "scratch1":
      if (scratch.scratch1 !== 0n && scratch.scratch1 !== 1n) {
        throw new Error("scratch1 is not Boolean");
      }
      value = scratch.scratch1 === 1n;
      break;
  }
  return instruction.predicate.inverted ? !value : value;
}

function writeDest(
  destination: Register,
  value: bigint,
  state: Abi3State,
  scratch: { scratch0: bigint; scratch1: bigint },
): void {
  if (destination === "state0") state.state0 = value;
  else if (destination === "state1") state.state1 = value;
  else if (destination === "scratch0") scratch.scratch0 = value;
  else scratch.scratch1 = value;
}

export function executeAbi3(
  program: Instruction[],
  initial: Abi3State,
  context: Abi3Context,
): Abi3State {
  if (program.length !== INSTRUCTION_LIMIT) {
    throw new Error("Program must contain exactly 16 instructions");
  }
  const state: Abi3State = {
    state0: asU64(initial.state0, "state0"),
    state1: asU64(initial.state1, "state1"),
  };
  const scratch = { scratch0: 0n, scratch1: 0n };

  for (const instruction of program) {
    if (!predicateHolds(instruction, scratch, context)) {
      continue;
    }
    const left = readOperand(
      instruction.left,
      instruction.immediate,
      state,
      scratch,
      context,
    );
    const right = readOperand(
      instruction.right,
      instruction.immediate,
      state,
      scratch,
      context,
    );

    switch (instruction.opcode) {
      case "keep":
        break;
      case "move":
        writeDest(instruction.destination, left, state, scratch);
        break;
      case "add":
        writeDest(
          instruction.destination,
          asU64(left + right, "add"),
          state,
          scratch,
        );
        break;
      case "subtract":
        if (left < right) throw new Error("u64 underflow");
        writeDest(instruction.destination, left - right, state, scratch);
        break;
      case "min":
        writeDest(
          instruction.destination,
          left < right ? left : right,
          state,
          scratch,
        );
        break;
      case "max":
        writeDest(
          instruction.destination,
          left > right ? left : right,
          state,
          scratch,
        );
        break;
      case "less_than":
        writeDest(
          instruction.destination,
          left < right ? 1n : 0n,
          state,
          scratch,
        );
        break;
      case "equal":
        writeDest(
          instruction.destination,
          left === right ? 1n : 0n,
          state,
          scratch,
        );
        break;
      case "assert_equal":
        if (left !== right) throw new Error("assert_equal rejected the call");
        break;
      case "assert_less_or_equal":
        if (left > right) {
          throw new Error("assert_less_or_equal rejected the call");
        }
        break;
      default:
        throw new Error(`Unknown opcode ${instruction.opcode}`);
    }
  }

  return state;
}

export function compileProofRelayProgram(
  finalStage: bigint,
  stageBounty: bigint,
): Instruction[] {
  if (finalStage < 1n) {
    throw new Error("final_stage must be at least 1");
  }
  const lastOpen = (finalStage - 1n).toString();
  return padProgram([
    {
      opcode: "assert_less_or_equal",
      destination: "scratch0",
      left: "state0",
      right: "immediate",
      predicate: { source: "terminal", inverted: true },
      immediate: lastOpen,
    },
    {
      opcode: "assert_equal",
      destination: "scratch0",
      left: "payout",
      right: "immediate",
      predicate: { source: "terminal", inverted: true },
      immediate: stageBounty.toString(),
    },
    {
      opcode: "add",
      destination: "scratch0",
      left: "payout",
      right: "fee",
      predicate: { source: "terminal", inverted: true },
      immediate: "0",
    },
    {
      opcode: "subtract",
      destination: "state1",
      left: "state1",
      right: "scratch0",
      predicate: { source: "terminal", inverted: true },
      immediate: "0",
    },
    {
      opcode: "add",
      destination: "state0",
      left: "state0",
      right: "one",
      predicate: { source: "terminal", inverted: true },
      immediate: "0",
    },
    {
      opcode: "assert_equal",
      destination: "scratch1",
      left: "state0",
      right: "immediate",
      predicate: { source: "terminal", inverted: false },
      immediate: finalStage.toString(),
    },
  ]);
}

export function protocolInfo() {
  return {
    abi_version: ABI_VERSION,
    instructions: INSTRUCTION_LIMIT,
    persistent_registers: PERSISTENT_REGISTERS,
    scratch_registers: 2,
    opening_bytes: 699,
  };
}
