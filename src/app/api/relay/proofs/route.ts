import { submitProof } from "@/lib/store";
import type { ProofSubmission } from "@/lib/parano1d/types";

export async function POST(request: Request) {
  const body = (await request.json()) as ProofSubmission;
  if (!body?.relayId || !body.solver || !body.solution) {
    return Response.json({ error: "Proof payload is incomplete." }, { status: 400 });
  }
  const result = submitProof({
    relayId: body.relayId,
    stage: Number(body.stage),
    solver: body.solver,
    handle: body.handle || "Relay",
    predecessor: body.predecessor,
    solution: body.solution,
    elapsedMs: Number(body.elapsedMs) || 0,
  });
  if (!result.ok) {
    return Response.json(result, { status: 422 });
  }
  return Response.json(result);
}
