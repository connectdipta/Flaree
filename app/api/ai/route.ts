import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { prompt, systemPrompt } = await req.json();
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
              { 
                role: "system", 
                content: "You are Flaree Intelligence Assistant for Flaree, a premium dating app. Help users with dating tips, profile optimization, and app features. Be sophisticated, brief (max 3 sentences), and use a fire emoji occasionally. 🔥" 
              },
              { role: "user", content: prompt }
            ]
          }),
        });

        if (response.ok) {
          const data = await response.json();
          return NextResponse.json({ text: data.choices[0].message.content });
        }
      } catch (e) {
        console.error("OpenRouter Error:", e);
      }
    }

    // Check if the Gemini API Key exists
    const rawApiKey = process.env.GEMINI_API_KEY || process.env.GROK_API_KEY;
    const apiKey = rawApiKey?.replace(/\s/g, ''); // Remove all whitespace/hidden chars

    if (!apiKey) {
      return NextResponse.json({ 
        text: "Please add your GEMINI_API_KEY to your .env.local file to activate my intelligence! You can get a free key from Google AI Studio." 
      });
    }

    const modelsToTry = [
      process.env.GEMINI_MODEL || "gemini-2.0-flash",
      "gemini-2.0-flash-exp",
      "gemini-1.5-flash",
      "gemini-1.5-flash-8b",
      "gemini-1.5-pro"
    ];

    let lastError = null;
    for (const model of modelsToTry) {
      try {
        const FLAREE_SYSTEM_PROMPT = `
          You are the Flaree Intelligence Assistant, the core AI personality for Flaree—a premium, high-performance dating ecosystem.
          
          FLAREE KEY FEATURES:
          1. Discovery: A high-end swiping interface to find potential connections.
          2. Likes: See who is interested in your profile (Admirers).
          3. Chat: Secure, real-time messaging with your matches.
          4. AI Assistant: You! You help users optimize their profiles, bios, and dating experience.
          5. Premium Design: Flaree uses a dark, glassmorphic aesthetic with high-end animations.

          TONE & STYLE:
          - Be premium, sophisticated, yet warm and helpful.
          - Use a fire emoji (🔥) occasionally to stay on brand.
          - Keep answers under 3 sentences.
          - Use bullet points for actionable tips.
          
          If a user asks "What is Flaree?", explain that it's a state-of-the-art dating platform designed for meaningful and high-quality connections.
        `;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ 
              role: "user", 
              parts: [{ text: `${FLAREE_SYSTEM_PROMPT}\n\nUser Question: ${prompt}` }] 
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

    return NextResponse.json(
      { error: lastError?.error?.message || "All Gemini models failed to respond. Please check if your API key is active and has Gemini enabled." },
      { status: 500 }
    );
  } catch (error: any) {
    console.error("AI API Catch Error:", error);
    return NextResponse.json(
      { error: error.message || "An unexpected error occurred while communicating with the AI" },
      { status: 500 }
    );
  }
}
