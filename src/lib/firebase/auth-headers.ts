"use client";

import { auth } from "./client";

/**
 * Returns Authorization headers for authenticated Next.js API requests.
 * Leaves Content-Type untouched when callers pass FormData.
 */
export async function getClientAuthHeaders(
  extraHeaders?: Record<string, string>
): Promise<Record<string, string>> {
  const headers: Record<string, string> = { ...(extraHeaders || {}) };
  try {
    if (auth.currentUser) {
      const token = await auth.currentUser.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
        return headers;
      }
    }
  } catch {
    // Ignore token fetch error cleanly
  }

  if (typeof window !== "undefined" && localStorage.getItem("smart_med_demo_user")) {
    headers.Authorization = "Bearer demo_token";
  }
  return headers;
}
