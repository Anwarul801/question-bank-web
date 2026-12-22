import { API_URL } from "@/lib/api";
import { laravelPath, signHeaders, websiteHeaders } from "@/lib/sign";

/**
 * Proxy for the browser: /api/v1/* → Laravel /api/v1/*.
 * Adds the app signature (the key never reaches the browser) and passes
 * the learner's token and device id through. Nothing is cached here.
 */
async function forward(req: Request, ctx: RouteContext<"/api/v1/[...path]">) {
  const { path } = await ctx.params;
  const rel = path.map(encodeURIComponent).join("/");
  const url = new URL(req.url);
  const target = `${API_URL}/${rel}${url.search}`;

  // The visitor's address as Nginx saw it (X-Real-IP is overwritten there, so a browser cannot fake it).
  const visitor = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() ?? "";
  const headers: Record<string, string> = { Accept: "application/json", ...websiteHeaders(visitor), ...signHeaders(laravelPath(rel)) };
  for (const h of ["authorization", "content-type", "x-device-id"]) {
    const v = req.headers.get(h);
    if (v) headers[h] = v;
  }
  const ip = req.headers.get("x-forwarded-for");
  if (ip) headers["x-forwarded-for"] = ip;

  const hasBody = !["GET", "HEAD"].includes(req.method);
  try {
    const res = await fetch(target, {
      method: req.method,
      headers,
      body: hasBody ? await req.arrayBuffer() : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    return new Response(res.body, {
      status: res.status,
      headers: { "content-type": res.headers.get("content-type") ?? "application/json", "cache-control": "no-store" },
    });
  } catch {
    return Response.json({ message: "সার্ভারের সাথে যোগাযোগ করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।" }, { status: 502 });
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
