import { connection } from "next/server";
import { activitySeries, leaderboard } from "@/lib/store";

export async function GET() {
  await connection();
  return Response.json({
    ranks: leaderboard(),
    activity: activitySeries(),
  });
}
