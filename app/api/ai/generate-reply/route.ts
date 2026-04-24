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

const DEFAULT_REPLY = "Hey! How's your day going? ✨";

function buildReplySystemPrompt(matchName: string, matchBio?: string) {
  return `You are Flaree Messaging Copilot inside the Flaree dating app.
Your job: generate one short reply message the user can send now.
Context: Match Name: ${matchName}. Match Bio: ${matchBio || "No bio."}.
Style rules: warm, respectful, light-flirty, natural, no cringe, no quotes around output, max 1-2 sentences.`;
}

export async function POST(req: Request) {
  try {
    const { matchName, matchBio, recentMessages } = await req.json();
    const openRouterKey = cleanEnv(process.env.OPENROUTER_API_KEY);
    const systemPrompt = buildReplySystemPrompt(matchName, matchBio);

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
        const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
          { role: "system", content: systemPrompt },
        ];
        
        if (recentMessages && recentMessages.length > 0) {
          recentMessages.forEach((msg: any) => {
            messages.push({
              role: msg.role === "user" ? "user" : "assistant",
              content: msg.text || "image"
            });
          });
        }

        for (const model of modelsToTry) {
          const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${openRouterKey}`,
            },
            body: JSON.stringify({
              model,
              messages,
              temperature: 0.75,
              max_tokens: 120,
            }),
          });

          if (response.ok) {
            const data = await response.json();
            const reply = data?.choices?.[0]?.message?.content?.trim();
            if (reply) return NextResponse.json({ reply });
          }
        }
      } catch (e) {
        console.error("OpenRouter Reply Error:", e);
      }
    }

    // Check if the Gemini API Key exists
    const apiKey = cleanEnv(process.env.GEMINI_API_KEY) || cleanEnv(process.env.GROK_API_KEY);

    if (!apiKey) {
      return NextResponse.json({ reply: DEFAULT_REPLY });
    }

    // Prepare history for Gemini
    const contents = [];
    
    contents.push({
      role: "user",
      parts: [{ text: systemPrompt }]
    });
    
    contents.push({
      role: "model",
      parts: [{ text: "Understood. I will provide short, engaging, and flirty responses." }]
    });

    if (recentMessages && recentMessages.length > 0) {
      recentMessages.forEach((msg: any) => {
        contents.push({
          role: msg.role === "user" ? "user" : "model",
          parts: [{ text: msg.text || "image" }]
        });
      });
      contents.push({
        role: "user",
        parts: [{ text: "Based on the conversation above, generate my next reply to send. Return only the exact text of the message." }]
      });
    } else {
      contents.push({
        role: "user",
        parts: [{ text: "This is the start of the conversation. Generate a great first message. Return only the exact text of the message." }]
      });
    }

    const modelsToTry = [
      cleanEnv(process.env.GEMINI_MODEL) || "gemini-1.5-flash",
      "gemini-1.5-flash-latest",
      "gemini-pro"
    ];

    let lastError = null;
    for (const model of modelsToTry) {
      try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: contents,
            generationConfig: { temperature: 0.7 }
          }),
        });

        if (response.ok) {
          const data = await response.json();
          if (data.candidates && data.candidates[0].content && data.candidates[0].content.parts.length > 0) {
            return NextResponse.json({ reply: data.candidates[0].content.parts[0].text.trim() });
          }
        } else {
          lastError = await response.json().catch(() => ({}));
          if (response.status !== 404) break;
        }
      } catch (err) {
        console.error(`Reply: Model ${model} failed:`, err);
      }
    }

    return NextResponse.json({ reply: DEFAULT_REPLY });

  } catch (error: any) {
    console.error("AI Reply Error:", error);
    return NextResponse.json({ reply: DEFAULT_REPLY });
  }
}
