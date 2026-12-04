/**
 * Multi-Provider Clinical Chat LLM Client
 * Supports Google Gemini, Groq, and OpenRouter (with multi-key rotation & automatic fallback).
 */

import type { ChatHistoryTurn } from "./health-chatbot";

export interface LlmChatRequest {
  systemInstruction: string;
  history: ChatHistoryTurn[];
  message: string;
}

export interface LlmChatResult {
  text: string;
  provider: "gemini" | "groq" | "openrouter";
}

function parseKeys(single?: string, multi?: string): string[] {
  const combined = [single || "", multi || ""].join(",");
  return Array.from(
    new Set(
      combined
        .split(",")
        .map((k) => k.trim())
        .filter((k) => k.length > 0 && !k.includes("Placeholder"))
    )
  );
}

async function callGemini(
  apiKey: string,
  req: LlmChatRequest
): Promise<string | null> {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const contents = [
    ...req.history.slice(-6).map((h) => ({
      role: h.role === "assistant" ? "model" : "user",
      parts: [{ text: h.content }],
    })),
    { role: "user", parts: [{ text: req.message }] },
  ];

  const payload = JSON.stringify({
    systemInstruction: { parts: [{ text: req.systemInstruction }] },
    contents,
    generationConfig: { temperature: 0.25, maxOutputTokens: 500 },
  });

  const endpoints = apiKey.startsWith("AQ.")
    ? [
        `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
      ]
    : [
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
      ];

  for (const url of endpoints) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        signal: controller.signal,
      });
      if (!res.ok) continue;
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof text === "string" && text.trim().length > 10) {
        return text.trim();
      }
    } catch {
      // Try next endpoint
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function callOpenAICompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  req: LlmChatRequest,
  extraHeaders?: Record<string, string>
): Promise<string | null> {
  const messages = [
    { role: "system", content: req.systemInstruction },
    ...req.history.slice(-6).map((h) => ({
      role: h.role,
      content: h.content,
    })),
    { role: "user", content: req.message },
  ];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        ...(extraHeaders || {}),
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.25,
        max_tokens: 500,
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content;
    return typeof text === "string" && text.trim().length > 10
      ? text.trim()
      : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function generateWithConfiguredProviders(
  req: LlmChatRequest
): Promise<LlmChatResult | null> {
  const geminiKeys = parseKeys(
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEYS
  );
  const groqKeys = parseKeys(
    process.env.GROQ_API_KEY,
    process.env.GROQ_API_KEYS
  );
  const openRouterKeys = parseKeys(
    process.env.OPENROUTER_API_KEY,
    process.env.OPENROUTER_API_KEYS
  );

  const defaultOrder = ["gemini", "groq", "openrouter"];
  const order = (process.env.AI_PROVIDER_ORDER || "")
    .split(",")
    .map((p) => p.trim().toLowerCase())
    .filter((p) => defaultOrder.includes(p));
  const providerOrder = order.length > 0 ? order : defaultOrder;

  for (const provider of providerOrder) {
    if (provider === "gemini") {
      for (const key of geminiKeys) {
        const text = await callGemini(key, req);
        if (text) return { text, provider: "gemini" };
      }
    } else if (provider === "groq") {
      const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
      for (const key of groqKeys) {
        const text = await callOpenAICompatible(
          "https://api.groq.com/openai/v1/chat/completions",
          key,
          model,
          req
        );
        if (text) return { text, provider: "groq" };
      }
    } else if (provider === "openrouter") {
      const model =
        process.env.OPENROUTER_MODEL ||
        "meta-llama/llama-3.3-70b-instruct:free";
      for (const key of openRouterKeys) {
        const text = await callOpenAICompatible(
          "https://openrouter.ai/api/v1/chat/completions",
          key,
          model,
          req,
          {
            "HTTP-Referer":
              process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
            "X-Title": "Smart Medication Adherence Platform",
          }
        );
        if (text) return { text, provider: "openrouter" };
      }
    }
  }

  return null;
}
