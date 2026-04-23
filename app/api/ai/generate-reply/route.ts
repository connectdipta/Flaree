import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { matchName, matchBio, recentMessages } = await req.json();
    const openRouterKey = process.env.OPENROUTER_API_KEY;

    if (openRouterKey) {
      const model = process.env.OPENROUTER_MODEL || "google/gemini-2.0-flash-001";
      try {
        const messages = [
          { role: "system", content: `You are a witty, charming dating app assistant helping a user reply to their match. Match Name: ${matchName}. Match Bio: ${matchBio || "No bio."}. Keep the reply short (1-2 sentences), engaging, flirty but respectful. Do not use quotes around the message.` }
        ];
        
        if (recentMessages && recentMessages.length > 0) {
          recentMessages.forEach((msg: any) => {
            messages.push({
              role: msg.role === "user" ? "user" : "assistant",
              content: msg.text || "image"
            });
          });
        }

        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${openRouterKey}`,
          },
          body: JSON.stringify({
            model: model,
            messages: messages,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          return NextResponse.json({ reply: data.choices[0].message.content.trim() });
        }
      } catch (e) {
        console.error("OpenRouter Reply Error:", e);
      }
    }

    // Check if the Gemini API Key exists
    const rawApiKey = process.env.GEMINI_API_KEY || process.env.GROK_API_KEY;
    const apiKey = rawApiKey?.replace(/\s/g, '');

    if (!apiKey) {
      return NextResponse.json({ reply: "Please add GEMINI_API_KEY to your .env.local file to use the AI generate feature." });
    }

    // Prepare history for Gemini
    const contents = [];
    
    contents.push({
      role: "user",
      parts: [{ text: `You are a witty, charming dating app assistant helping a user reply to their match. Match Name: ${matchName}. Match Bio: ${matchBio || "No bio."}. Keep the reply short (1-2 sentences), engaging, flirty but respectful. Do not use quotes around the message.` }]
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
      process.env.GEMINI_MODEL || "gemini-1.5-flash",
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

    return NextResponse.json({ reply: "Hey! How's your day going? ✨" });

  } catch (error: any) {
    console.error("AI Reply Error:", error);
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
