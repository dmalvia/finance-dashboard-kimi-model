import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const SYSTEM_PROMPT =
  "You are a financial AI assistant. Answer the user's question using only the provided JSON data. Be concise.";

type ChatRequest = {
  message?: unknown;
  region?: unknown;
  data?: unknown;
};

export async function POST(request: NextRequest) {
  let body: ChatRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    return NextResponse.json(
      { error: "Field `message` is required." },
      { status: 400 },
    );
  }
  if (message.length > 2000) {
    return NextResponse.json(
      { error: "Message is too long (max 2000 characters)." },
      { status: 400 },
    );
  }

  const apiKey = process.env.MOONSHOT_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "MOONSHOT_API_KEY is not configured. Add it to .env.local and restart the dev server.",
      },
      { status: 500 },
    );
  }

  const region = typeof body.region === "string" ? body.region : "All";
  const rows = Array.isArray(body.data) ? body.data : [];

  const client = new OpenAI({
    apiKey,
    baseURL: "https://api.moonshot.ai/v1",
  });

  try {
    const completion = await client.chat.completions.create({
      model: "kimi-k3.1-pro",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Dashboard data (region filter: ${region}), ${rows.length} rows, JSON:\n${JSON.stringify(rows)}\n\nQuestion: ${message}`,
        },
      ],
    });

    const answer =
      completion.choices[0]?.message?.content?.trim() ??
      "I couldn't generate an answer from the data.";
    return NextResponse.json({ answer });
  } catch (e) {
    console.error("Kimi API error:", e);
    return NextResponse.json(
      { error: "The AI service is unavailable right now. Please try again." },
      { status: 502 },
    );
  }
}
