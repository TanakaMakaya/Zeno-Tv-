import { connection } from "next/server";
import { getData } from "@/lib/iptv";

export async function GET() {
  await connection(); // always run at request time, never at build
  try {
    return Response.json((await getData()).filters);
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Could not load filters." }, { status: 502 });
  }
}
