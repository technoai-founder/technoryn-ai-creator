
const ALLOWED_ORIGIN = "https://creator.technorynai.us.ci";

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");

    const corsHeaders = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Vary": "Origin"
    };

    if (origin !== ALLOWED_ORIGIN) {
      return Response.json({ error: "Origin not allowed" }, { status: 403 });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return Response.json(
        { error: "Method not allowed" },
        { status: 405, headers: corsHeaders }
      );
    }

    try {
      const body = await request.json();
      const prompt = body.prompt;

      if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 2048) {
        return Response.json(
          { error: "Enter a prompt of up to 2048 characters." },
          { status: 400, headers: corsHeaders }
        );
      }

      const result = await env.AI.run(
        "@cf/black-forest-labs/flux-1-schnell",
        { prompt: prompt.trim() }
      );

      return Response.json(
        { image: `data:image/jpeg;base64,${result.image}` },
        { headers: corsHeaders }
      );
    } catch (error) {
      return Response.json(
        { error: "Image generation failed. Please try again." },
        { status: 500, headers: corsHeaders }
      );
    }
  }
};
