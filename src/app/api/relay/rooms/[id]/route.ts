import { currentPuzzle, getRoom, verifyChain } from "@/lib/store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const room = getRoom(id);
  if (!room) {
    return Response.json({ error: "Relay room was not found." }, { status: 404 });
  }
  return Response.json({
    room,
    puzzle: currentPuzzle(id),
    chain: verifyChain(id),
  });
}
