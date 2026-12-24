import { listRelics } from "@/lib/store";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const owner = url.searchParams.get("owner") ?? undefined;
  return Response.json({ relics: listRelics(owner) });
}
