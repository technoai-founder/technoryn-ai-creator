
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

    const reply = (data, status = 200) =>
      Response.json(data, { status, headers: corsHeaders });

    if (origin !== ALLOWED_ORIGIN) {
      return reply({ error: "Origin not allowed" }, 403);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return reply({ error: "Method not allowed" }, 405);
    }

    try {
      const authorization = request.headers.get("Authorization");

      if (!authorization?.startsWith("Bearer ")) {
        return reply({ error: "Please sign in first." }, 401);
      }

      const token = authorization.slice(7);
      const supabaseUrl = env.SUPABASE_URL.replace(/\/$/, "");
      const apiKey = env.SUPABASE_PUBLISHABLE_KEY;

      if (!apiKey) {
        return reply({ error: "Server configuration error." }, 500);
      }

      const headers = {
        apikey: apiKey,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      };

      const authResponse = await fetch(
        `${supabaseUrl}/auth/v1/user`,
        { headers }
      );

      if (!authResponse.ok) {
        return reply({ error: "Your session is invalid. Please sign in again." }, 401);
      }

      const user = await authResponse.json();

      if (!user.id) {
        return reply({ error: "Authentication failed." }, 401);
      }

      const body = await request.json();
      const prompt = body.prompt;

      if (
        typeof prompt !== "string" ||
        !prompt.trim() ||
        prompt.length > 2048
      ) {
        return reply({
          error: "Enter a prompt of up to 2048 characters."
        }, 400);
      }

      const balanceResponse = await fetch(
        `${supabaseUrl}/rest/v1/rpc/get_my_credits`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({})
        }
      );

      if (!balanceResponse.ok) {
        return reply({ error: "Unable to check your credits." }, 500);
      }

      const balanceData = await balanceResponse.json();
      const balance = Array.isArray(balanceData)
        ? balanceData[0]?.balance
        : balanceData?.balance;

      if (typeof balance !== "number" || balance < 10) {
        return reply({ error: "You have insufficient credits." }, 402);
      }

      const result = await env.AI.run(
        "@cf/black-forest-labs/flux-1-schnell",
        { prompt: prompt.trim() }
      );

      if (!result?.image) {
        return reply({ error: "Image generation failed." }, 500);
      }

      const deductionResponse = await fetch(
        `${supabaseUrl}/rest/v1/rpc/use_creator_credits`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({ credits_to_use: 10 })
        }
      );

      if (!deductionResponse.ok) {
        return reply({ error: "Credit deduction failed. Please try again." }, 500);
      }

      const deducted = await deductionResponse.json();

      if (deducted !== true) {
        return reply({
          error: "Your credits are insufficient. Please try again."
        }, 402);
      }

      return reply({
        image: `data:image/jpeg;base64,${result.image}`
      });

    } catch (error) {
      return reply({
        error: "Image generation failed. Please try again."
      }, 500);
    }
  }
};
        
