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

export interface LlmAttemptSummary {
  result: LlmChatResult | null;
  errors: string[];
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
  req: LlmChatRequest,
  errors: string[]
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
      if (!res.ok) {
        errors.push(`gemini:${res.status}`);
        continue;
      }
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof text === "string" && text.trim().length > 0) {
        return text.trim();
      }
      errors.push("gemini:empty");
    } catch {
      errors.push("gemini:network");
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function callOpenAICompatible(
  providerName: "groq" | "openrouter",
  endpoint: string,
  apiKey: string,
  model: string,
  req: LlmChatRequest,
  errors: string[],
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
    if (!res.ok) {
      errors.push(`${providerName}:${res.status}`);
      return null;
    }
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content;
    if (typeof text === "string" && text.trim().length > 0) {
      return text.trim();
    }
    errors.push(`${providerName}:empty`);
    return null;
  } catch {
    errors.push(`${providerName}:network`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function generateWithConfiguredProviders(
  req: LlmChatRequest
): Promise<LlmAttemptSummary> {
  const errors: string[] = [];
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
        const text = await callGemini(key, req, errors);
        if (text) return { result: { text, provider: "gemini" }, errors };
      }
    } else if (provider === "groq") {
      const models = [
        process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
        "llama-3.1-8b-instant",
      ];
      for (const key of groqKeys) {
        for (const model of models) {
          const text = await callOpenAICompatible(
            "groq",
            "https://api.groq.com/openai/v1/chat/completions",
            key,
            model,
            req,
            errors
          );
          if (text) return { result: { text, provider: "groq" }, errors };
        }
      }
    } else if (provider === "openrouter") {
      const models = [
        process.env.OPENROUTER_MODEL || "openrouter/free",
        "meta-llama/llama-3.3-70b-instruct:free",
      ];
      for (const key of openRouterKeys) {
        for (const model of models) {
          const text = await callOpenAICompatible(
            "openrouter",
            "https://openrouter.ai/api/v1/chat/completions",
            key,
            model,
            req,
            errors,
            {
              "HTTP-Referer":
                process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
              "X-Title": "Smart Medication Adherence Platform",
            }
          );
          if (text) return { result: { text, provider: "openrouter" }, errors };
        }
      }
    }
  }

  if (
    geminiKeys.length === 0 &&
    groqKeys.length === 0 &&
    openRouterKeys.length === 0
  ) {
    errors.push("no_keys_configured");
  }

  return { result: null, errors };
}
