import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { name, bio } = await req.json();
    const openRouterKey = process.env.OPENROUTER_API_KEY;

    if (openRouterKey) {
      const model = process.env.OPENROUTER_MODEL || "google/gemini-2.0-flash-001";
      try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${openRouterKey}`,
          },
          body: JSON.stringify({
            model: model,
            messages: [
              { role: "user", content: `You are a witty, charming dating app assistant. Generate exactly 3 short, distinct, creative icebreaker phrases (max 7 words each) that the user could send, based on the match's name and bio. Format ONLY as a raw JSON array of 3 strings. Match Name: ${name}\nMatch Bio: ${bio || "No bio."}` }
            ]
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const content = data.choices[0].message.content;
          const cleaned = content.replace(/```json/g, '').replace(/```/g, '').trim();
          return NextResponse.json({ icebreakers: JSON.parse(cleaned) });
        }
      } catch (e) {
        console.error("OpenRouter Icebreakers Error:", e);
      }
    }

    // Check if the Gemini API Key exists
    const rawApiKey = process.env.GEMINI_API_KEY || process.env.GROK_API_KEY;
    const apiKey = rawApiKey?.replace(/\s/g, '');

    if (!apiKey) {
      return NextResponse.json({ 
        icebreakers: [
          "Please add GEMINI_API_KEY",
          "to your .env.local file",
          "to use AI Icebreakers!"
        ]
      });
    }

    const modelsToTry = [
      process.env.GEMINI_MODEL || "gemini-1.5-flash",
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
          const content = data.candidates[0].content.parts[0].text;
          const cleaned = content.replace(/```json/g, '').replace(/```/g, '').trim();
          icebreakers = JSON.parse(cleaned);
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
    return NextResponse.json({ 
      icebreakers: [
        `Ask ${name} about their day ✨`,
        `Compliment ${name}'s style 💫`,
        `Ask ${name} for a fun fact 🎲`
      ]
    });

  } catch (error: any) {
    console.error("AI Icebreakers Error:", error);
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
