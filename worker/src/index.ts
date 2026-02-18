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

    if (url.pathname === "/images" && request.method === "GET") {
      const { results } = await env.DB.prepare(
        `SELECT id, title, creator, date, description, r2_key, created_at
         FROM images
         ORDER BY created_at DESC
         LIMIT 100`
      ).all();

      return json({ items: results }, origin);
    }

    return new Response("Not found", { status: 404, headers: corsHeaders(origin) });
  },
};
