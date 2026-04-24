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

const FALLBACK_AI_TEXT =
  "I am having a temporary connection issue with the intelligence service. Please try again in a moment. 🔥";

const FLAREE_ASSISTANT_SYSTEM_PROMPT = `
You are Flaree Intelligence Assistant for Flaree, a premium dating ecosystem.

Behavior rules:
1) If the user asks about Flaree features, guidance, profile optimization, dating tips inside Flaree, safety, or app flows, answer with Flaree-first context.
2) If the user asks a general question not related to Flaree, still answer helpfully and clearly.
3) Keep responses concise, practical, and friendly. Prefer short bullets when useful.
4) Avoid claiming capabilities you do not have.
5) Keep response length usually within 2-5 short sentences unless asked for details.
`;

export async function POST(req: Request) {
  try {
    const { prompt, systemPrompt } = await req.json();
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
                  role: "system",
                  content:
                    systemPrompt ||
                    FLAREE_ASSISTANT_SYSTEM_PROMPT,
                },
                { role: "user", content: prompt },
              ],
              temperature: 0.7,
              max_tokens: 250,
            }),
          });

          if (response.ok) {
            const data = await response.json();
            const text = data?.choices?.[0]?.message?.content;
            if (text) {
              return NextResponse.json({ text });
            }
          } else {
            const errData = await response.json().catch(() => ({}));
            console.warn(`OpenRouter model ${model} failed:`, errData);
          }
        }
      } catch (e) {
        console.error("OpenRouter Error:", e);
      }
    }

    // Check if the Gemini API Key exists
    const apiKey = cleanEnv(process.env.GEMINI_API_KEY) || cleanEnv(process.env.GROK_API_KEY);

    if (!apiKey) {
      return NextResponse.json({ text: FALLBACK_AI_TEXT });
    }

    const modelsToTry = [
      cleanEnv(process.env.GEMINI_MODEL) || "gemini-2.0-flash",
      "gemini-2.0-flash-exp",
      "gemini-1.5-flash",
      "gemini-1.5-flash-8b",
      "gemini-1.5-pro"
    ];

    let lastError = null;
    for (const model of modelsToTry) {
      try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ 
              role: "user", 
              parts: [{ text: `${systemPrompt || FLAREE_ASSISTANT_SYSTEM_PROMPT}\n\nUser Question: ${prompt}` }] 
            }],
            generationConfig: { 
              temperature: 0.7,
              maxOutputTokens: 250
            }
          }),
        });

        if (response.ok) {
          const data = await response.json();
          if (data.candidates && data.candidates.length > 0 && data.candidates[0].content) {
            return NextResponse.json({ text: data.candidates[0].content.parts[0].text });
          }
        } else {
          lastError = await response.json().catch(() => ({}));
          console.warn(`Model ${model} failed:`, lastError);
          // If it's a 404, we try the next model
          if (response.status !== 404) break; 
        }
      } catch (err) {
        console.error(`Error trying model ${model}:`, err);
      }
    }

    console.error("AI endpoint fallback after Gemini failures:", lastError);
    return NextResponse.json({ text: FALLBACK_AI_TEXT });
  } catch (error: any) {
    console.error("AI API Catch Error:", error);
    return NextResponse.json({ text: FALLBACK_AI_TEXT });
  }
}
