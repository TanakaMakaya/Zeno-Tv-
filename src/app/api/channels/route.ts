import { getData } from "@/lib/iptv";

const PAGE_SIZE = 60;

export async function GET(request: Request) {
	const params = new URL(request.url).searchParams;
	const q = params.get("q")?.trim().toLowerCase();
	const country = params.get("country");
	const category = params.get("category");
	const ids = params.get("ids");
	const page = Math.max(0, Number(params.get("page")) || 0);

	try {
		const { channels } = await getData();
		const wanted = ids === null ? null : new Set(ids.split(","));
		const matches = channels.filter(
			(c) =>
				(!wanted || wanted.has(c.id)) &&
				(!q || c.name.toLowerCase().includes(q)) &&
				(!country || c.country === country) &&
				(!category || c.categories.includes(category)),
		);
		return Response.json({
			total: matches.length,
			channels: matches.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
		});
	} catch (error) {
		console.error(error);
		return Response.json(
			{ error: "Could not load channels from iptv-org." },
			{ status: 502 },
		);
	}
}
