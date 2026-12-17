export function createFootballHandler(provider) {
  return async (request) => {
    const url = new URL(request.url);
    const headers = {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    };
    const json = (body, status = 200) =>
      new Response(JSON.stringify(body), { status, headers });
    if (url.pathname !== "/api/football")
      return json({ error: "Not found" }, 404);
    if (request.method !== "GET") {
      headers.Allow = "GET";
      return json({ error: "GET required" }, 405);
    }
    try {
      const action = url.searchParams.get("action");
      const value = await provider.read(action, {
        league: url.searchParams.get("league"),
        team: url.searchParams.get("team"),
      });
      headers["Cache-Control"] =
        "public, max-age=" + (action === "scoreboard" ? 15 : 300);
      return json(value);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Football data unavailable";
      return json(
        { error: message },
        /Invalid|Unsupported|Choose/.test(message) ? 400 : 502,
      );
    }
  };
}
