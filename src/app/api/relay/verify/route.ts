import { verifyChain } from "@/lib/store";
import { verifyPuzzle, buildPuzzle } from "@/lib/parano1d";
import type { StageSolution } from "@/lib/parano1d/types";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    relayId?: string;
    stage?: number;
    predecessor?: string;
    solution?: StageSolution;
  };

  if (body.relayId && !body.solution) {
    return Response.json(verifyChain(body.relayId));
  }

  if (!body.stage || !body.predecessor || !body.solution) {
    return Response.json({ error: "Verification payload is incomplete." }, { status: 400 });
  }

  const puzzle = buildPuzzle(body.stage, body.predecessor);
  const result = verifyPuzzle(puzzle, body.solution);
  return Response.json(result, { status: result.ok ? 200 : 422 });
}
