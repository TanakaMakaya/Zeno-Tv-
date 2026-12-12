import { getSource } from "@/lib/archive";
import { MOVIES } from "@/lib/movies";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const movie = MOVIES.find((m) => m.slug === slug);
  if (!movie) return Response.json({ error: "Unknown movie." }, { status: 404 });
  try {
    const source = await getSource(movie);
    if (source) return Response.json(source);
    return Response.json({ error: "No playable copy was found on the Internet Archive." }, { status: 404 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Could not reach the Internet Archive." }, { status: 502 });
  }
}
