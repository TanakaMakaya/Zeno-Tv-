import { getSource } from "@/lib/archive";
import { MOVIES } from "@/lib/movies";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const movie = MOVIES.find((m) => m.slug === slug);
  const source = movie ? await getSource(movie).catch(() => null) : null;
  return source ? Response.redirect(source.poster, 302) : new Response(null, { status: 404 });
}
