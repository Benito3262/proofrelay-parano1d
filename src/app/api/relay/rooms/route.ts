import { createRoom, listRooms } from "@/lib/store";

export async function GET() {
  return Response.json({ rooms: listRooms() });
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    name?: string;
    tagline?: string;
    difficulty?: "Initiate" | "Cipher" | "Singularity";
  };
  if (!body.name || body.name.trim().length < 3) {
    return Response.json({ error: "Name a relay with at least three characters." }, { status: 400 });
  }
  const room = createRoom({
    name: body.name.trim(),
    tagline: body.tagline,
    difficulty: body.difficulty,
  });
  return Response.json({ room }, { status: 201 });
}
