import { z } from "zod";

import { localDemoAllowed, localDemoToken } from "@/lib/local-demo-session";
import { localDemoIdentity } from "@/lib/local-demo-store";

const coordinates = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

const photonResult = z.object({
  features: z.array(z.object({ properties: z.record(z.string(), z.unknown()) })),
});

let lastDemoRequest = 0;

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return Response.json({}, { status: 403 });
  const demo = await localDemoAllowed();
  if (demo && localDemoIdentity(await localDemoToken())?.role !== "owner")
    return Response.json({}, { status: 401 });

  const endpoint =
    process.env.RESTAURANT_GEOCODER_URL || (demo ? "https://photon.komoot.io/reverse" : "");
  if (!endpoint) return Response.json({}, { status: 503 });

  const input = coordinates.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({}, { status: 400 });
  if (demo && Date.now() - lastDemoRequest < 1000) return Response.json({}, { status: 429 });
  if (demo) lastDemoRequest = Date.now();

  try {
    const url = new URL(endpoint);
    url.searchParams.set("lat", input.data.latitude.toFixed(5));
    url.searchParams.set("lon", input.data.longitude.toFixed(5));
    url.searchParams.set("limit", "1");
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!response.ok) return Response.json({}, { status: 502 });
    const place = photonResult.parse(await response.json()).features[0]?.properties;
    if (!place) return Response.json({}, { status: 404 });
    const text = (key: string) => (typeof place[key] === "string" ? place[key].trim() : "");
    const street = [text("housenumber"), text("street")].filter(Boolean).join(" ");
    const address = [
      ...new Set(
        [
          street || text("name"),
          text("district"),
          text("city") || text("county"),
          text("state"),
          text("postcode"),
          text("country"),
        ].filter(Boolean),
      ),
    ].join(", ");
    const country = text("countrycode").toUpperCase();
    if (!address || address.length > 240 || !/^[A-Z]{2}$/.test(country))
      return Response.json({}, { status: 404 });
    return Response.json({ address, country });
  } catch {
    return Response.json({}, { status: 502 });
  }
}
