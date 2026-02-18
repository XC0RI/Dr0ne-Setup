const ALLOWED_ORIGIN = "https://dr0ne-setup.pages.dev";

function corsHeaders(origin: string | null) {
  const allowed = origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN;
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
  };
}

function json(data: unknown, origin: string | null, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", ...corsHeaders(origin) },
  });
}

type Env = {
  DB: D1Database;
  BUCKET: R2Bucket;
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (url.pathname === "/" || url.pathname === "/health") {
      return json({ ok: true, path: url.pathname }, origin);
    }

    // D1: list images
    if (url.pathname === "/images" && request.method === "GET") {
      const { results } = await env.DB.prepare(
        `SELECT id, title, creator, date, description, r2_key, created_at
         FROM images
         ORDER BY created_at DESC
         LIMIT 100`
      ).all();

      return json({ items: results }, origin);
    }

    // R2: stream file by key
    // Example: /files/hello.txt  -> key = "hello.txt"
    if (url.pathname.startsWith("/files/") && request.method === "GET") {
      const key = decodeURIComponent(url.pathname.slice("/files/".length));
      if (!key) return new Response("Bad Request", { status: 400 });

      const obj = await env.BUCKET.get(key);
      if (!obj) return new Response("Not found", { status: 404 });

      const headers = new Headers();
      obj.writeHttpMetadata(headers);
      headers.set("etag", obj.httpEtag);
      headers.set("Cache-Control", "private, max-age=3600");

      // add CORS
      for (const [k, v] of Object.entries(corsHeaders(origin))) headers.set(k, v);

      return new Response(obj.body, { headers });
    }

    return new Response("Not found", { status: 404, headers: corsHeaders(origin) });
  },
};
