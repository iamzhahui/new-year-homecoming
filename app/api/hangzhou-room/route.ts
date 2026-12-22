import { env } from "cloudflare:workers";
import { handleHangzhouRoom } from "./store.mjs";

export async function POST(req: Request) {
  return handleHangzhouRoom(req, env.DB);
}
