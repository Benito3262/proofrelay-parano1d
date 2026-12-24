import { connection } from "next/server";
import { featuredRoom, globalProgress } from "@/lib/store";
import { protocolInfo } from "@/lib/parano1d";

export async function GET() {
  await connection();
  return Response.json({
    progress: globalProgress(),
    featured: featuredRoom(),
    protocol: protocolInfo(),
  });
}
