import { NextResponse } from "next/server";

function cleanEnv(value?: string): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim() || undefined;
  }
  return trimmed;
}

function fallbackIcebreakers(name: string) {
  return [
    `Ask ${name} about their day ✨`,
    `Compliment ${name}'s style 💫`,
    `Ask ${name} for a fun fact 🎲`,
  ];
}

function parseIcebreakers(content: string): string[] {
  const cleaned = content.replace(/```json/g, "").replace(/```/g, "").trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) {
      return parsed.map((v) => String(v)).filter(Boolean).slice(0, 3);
    }
  } catch {
    // fall through
  }

  // Fallback parser for non-JSON model output.
  const lines = cleaned
    .split("\n")
    .map((l) => l.replace(/^[-*\d.\s]+/, "").trim())
    .filter(Boolean)
    .slice(0, 3);
  return lines;
}

export async function POST(req: Request) {
  try {
    const { name, bio } = await req.json();
    const openRouterKey = cleanEnv(process.env.OPENROUTER_API_KEY);

    if (openRouterKey) {
      const configuredModel = cleanEnv(process.env.OPENROUTER_MODEL);
      const modelsToTry = Array.from(
        new Set([
          configuredModel || "google/gemini-2.0-flash-001",
          "google/gemini-2.0-flash-001",
          "openai/gpt-4o-mini",
        ])
      );
      try {
        for (const model of modelsToTry) {
          const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${openRouterKey}`,
            },
            body: JSON.stringify({
              model,
              messages: [
                {
                  role: "user",
                  content: `You are Flaree Messaging Copilot. Generate exactly 3 short, distinct, creative icebreaker phrases (max 7 words each) for this match. Format preferably as JSON array of 3 strings. Match Name: ${name}\nMatch Bio: ${bio || "No bio."}`,
                },
              ],
              temperature: 0.85,
              max_tokens: 140,
            }),
          });

          if (response.ok) {
            const data = await response.json();
            const content = data?.choices?.[0]?.message?.content || "";
            const parsed = parseIcebreakers(content);
            if (parsed.length > 0) return NextResponse.json({ icebreakers: parsed });
          }
        }
      } catch (e) {
        console.error("OpenRouter Icebreakers Error:", e);
      }
    }

    // Check if the Gemini API Key exists
    const apiKey = cleanEnv(process.env.GEMINI_API_KEY) || cleanEnv(process.env.GROK_API_KEY);

    if (!apiKey) {
      return NextResponse.json({ icebreakers: fallbackIcebreakers(name) });
    }

    const modelsToTry = [
      cleanEnv(process.env.GEMINI_MODEL) || "gemini-1.5-flash",
      "gemini-1.5-flash-latest",
      "gemini-pro"
    ];

    let lastError = null;
    let icebreakers = [];
    
    for (const model of modelsToTry) {
      try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: `You are a witty, charming dating app assistant. The user wants to start a conversation with a match. Generate exactly 3 short, distinct, creative icebreaker phrases (max 7 words each) that the user could send, based on the match's name and bio. Format ONLY as a raw JSON array of 3 strings. Match Name: ${name}\nMatch Bio: ${bio || "No bio."}` }] }],
            generationConfig: { temperature: 0.8 }
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const content = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          icebreakers = parseIcebreakers(content);
          if (icebreakers.length > 0) {
            return NextResponse.json({ icebreakers: icebreakers.slice(0, 3) });
          }
        } else {
          lastError = await response.json().catch(() => ({}));
          if (response.status !== 404) break;
        }
      } catch (err) {
        console.error(`Icebreakers: Model ${model} failed:`, err);
      }
    }

    // Fallback if all models fail
    return NextResponse.json({ icebreakers: fallbackIcebreakers(name) });

  } catch (error: any) {
    console.error("AI Icebreakers Error:", error);
    return NextResponse.json({ icebreakers: fallbackIcebreakers("your match") });
  }
}
