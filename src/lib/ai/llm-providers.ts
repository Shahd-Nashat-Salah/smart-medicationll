/**
 * Multi-Provider Clinical Chat LLM Client
 * Supports Google Gemini, Groq, and OpenRouter (with multi-key rotation,
 * dynamic model discovery on 404, and automatic fallback).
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

async function readErrorCode(res: Response): Promise<string> {
  try {
    const json = await res.json();
    const msg =
      json?.error?.message || json?.error?.code || json?.message || "";
    return typeof msg === "string" ? msg.slice(0, 80) : "";
  } catch {
    return "";
  }
}

async function callGemini(
  apiKey: string,
  req: LlmChatRequest,
  errors: string[]
): Promise<string | null> {
  const models = Array.from(
    new Set([
      process.env.GEMINI_MODEL || "gemini-2.5-flash",
      "gemini-2.0-flash",
    ])
  );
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

  for (const model of models) {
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
          const msg = await readErrorCode(res);
          errors.push(`gemini:${res.status}${msg ? `:${msg}` : ""}`);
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
  }
  return null;
}

async function discoverOpenAICompatibleModel(
  modelsUrl: string,
  apiKey: string,
  providerName: "groq" | "openrouter"
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(modelsUrl, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = await res.json();
    const list: Array<{ id?: string }> = Array.isArray(json?.data)
      ? json.data
      : [];
    const ids = list
      .map((m) => m.id)
      .filter((id): id is string => typeof id === "string");

    if (providerName === "groq") {
      return (
        ids.find(
          (id) =>
            (id.includes("llama") || id.includes("qwen") || id.includes("gemma")) &&
            !id.includes("whisper") &&
            !id.includes("guard")
        ) ||
        ids[0] ||
        null
      );
    }

    return (
      ids.find((id) => id === "openrouter/free") ||
      ids.find((id) => id.endsWith(":free")) ||
      ids[0] ||
      null
    );
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAICompatible(
  providerName: "groq" | "openrouter",
  endpoint: string,
  apiKey: string,
  model: string,
  req: LlmChatRequest,
  errors: string[],
  extraHeaders?: Record<string, string>
): Promise<{ text: string | null; status: number }> {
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
      const msg = await readErrorCode(res);
      errors.push(`${providerName}:${res.status}${msg ? `:${msg}` : ""}`);
      return { text: null, status: res.status };
    }
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content;
    if (typeof text === "string" && text.trim().length > 0) {
      return { text: text.trim(), status: res.status };
    }
    errors.push(`${providerName}:empty`);
    return { text: null, status: res.status };
  } catch {
    errors.push(`${providerName}:network`);
    return { text: null, status: 0 };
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
      const models = Array.from(
        new Set([
          process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
          "llama-3.1-8b-instant",
        ])
      );
      for (const key of groqKeys) {
        let saw404 = false;
        for (const model of models) {
          const attempt = await callOpenAICompatible(
            "groq",
            "https://api.groq.com/openai/v1/chat/completions",
            key,
            model,
            req,
            errors
          );
          if (attempt.text) {
            return { result: { text: attempt.text, provider: "groq" }, errors };
          }
          if (attempt.status === 404) saw404 = true;
        }
        if (saw404) {
          const discovered = await discoverOpenAICompatibleModel(
            "https://api.groq.com/openai/v1/models",
            key,
            "groq"
          );
          if (discovered && !models.includes(discovered)) {
            const attempt = await callOpenAICompatible(
              "groq",
              "https://api.groq.com/openai/v1/chat/completions",
              key,
              discovered,
              req,
              errors
            );
            if (attempt.text) {
              return { result: { text: attempt.text, provider: "groq" }, errors };
            }
          }
        }
      }
    } else if (provider === "openrouter") {
      const models = Array.from(
        new Set([
          process.env.OPENROUTER_MODEL || "openrouter/free",
          "openrouter/auto",
        ])
      );
      const extraHeaders = {
        "HTTP-Referer":
          process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
        "X-Title": "Smart Medication Adherence Platform",
      };
      for (const key of openRouterKeys) {
        let saw404 = false;
        for (const model of models) {
          const attempt = await callOpenAICompatible(
            "openrouter",
            "https://openrouter.ai/api/v1/chat/completions",
            key,
            model,
            req,
            errors,
            extraHeaders
          );
          if (attempt.text) {
            return {
              result: { text: attempt.text, provider: "openrouter" },
              errors,
            };
          }
          if (attempt.status === 404) saw404 = true;
        }
        if (saw404) {
          const discovered = await discoverOpenAICompatibleModel(
            "https://openrouter.ai/api/v1/models",
            key,
            "openrouter"
          );
          if (discovered && !models.includes(discovered)) {
            const attempt = await callOpenAICompatible(
              "openrouter",
              "https://openrouter.ai/api/v1/chat/completions",
              key,
              discovered,
              req,
              errors,
              extraHeaders
            );
            if (attempt.text) {
              return {
                result: { text: attempt.text, provider: "openrouter" },
                errors,
              };
            }
          }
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
