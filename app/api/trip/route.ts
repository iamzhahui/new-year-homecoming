import { getDb } from "@/db";
import { trips } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { westRequired } from "../../west-lake.mjs";
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || !("code" in body) || !("step" in body))
    return new Response(null, { status: 400 });
  const { code, step } = body;
  const guided = "guided" in body && body.guided === true;
  if (
    typeof code !== "string" ||
    !/^[a-f0-9]{12}$/.test(code) ||
    typeof step !== "number" ||
    !Number.isInteger(step) ||
    step < -1 ||
    step > 13
  )
    return new Response(null, { status: 400 });
  const db = getDb(),
    now = Date.now(),
    bits = step < 0 ? 0 : 1 << step, required = westRequired(step, guided);
  if (required) {
    const [updated] = await db.update(trips)
      .set({ bits: sql`trips.bits | ${bits}`, updated: now })
      .where(sql`${trips.code} = ${code} and (${trips.bits} & ${required}) = ${required}`)
      .returning();
    if (!updated) {
      const [current] = await db.select().from(trips).where(eq(trips.code, code));
      return Response.json({ bits: current?.bits || 0, now, waiting: true });
    }
    return Response.json({ bits: updated.bits, now });
  }
  const [row] = bits
    ? await db
        .insert(trips)
        .values({ code, bits, updated: now })
        .onConflictDoUpdate({
          target: trips.code,
          set: { bits: sql`trips.bits | ${bits}`, updated: now },
        })
        .returning()
    : await db.select().from(trips).where(eq(trips.code, code));
  return Response.json({ bits: row?.bits || 0, now });
}
