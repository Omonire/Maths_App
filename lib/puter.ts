"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

export function getPuter(): any {
  const w = window as any;
  return w.puter;
}

export async function ensurePuter(): Promise<any> {
  const puter = getPuter();
  if (!puter) {
    throw new Error(
      "Puter.js failed to load. Check your connection and ad-blockers, then reload."
    );
  }
  return puter;
}

export async function ocrImage(file: File | Blob): Promise<string> {
  const puter = await ensurePuter();
  try {
    const result = await puter.ai.img2txt(file);
    return typeof result === "string" ? result.trim() : String(result ?? "").trim();
  } catch (err: any) {
    const msg = String(err?.message ?? err);
    if (msg.includes("402") || msg.toLowerCase().includes("insufficient")) {
      throw new Error(
        "Puter free allowance exceeded for OCR. Sign in to Puter or try again later."
      );
    }
    if (msg.toLowerCase().includes("rate") || msg.includes("429")) {
      throw new Error("OCR rate limit hit. Wait a few seconds and try again.");
    }
    throw new Error(`Could not read the image: ${msg}`);
  }
}

export async function chatComplete(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  model?: string
): Promise<string> {
  const puter = await ensurePuter();
  try {
    const opts: any = {};
    if (model) opts.model = model;

    const res = await puter.ai.chat(messages, opts);

    if (typeof res === "string") return res;

    if (res && typeof res === "object") {
      const anyRes = res as any;
      if (typeof anyRes.message === "string") return anyRes.message;
      if (anyRes.message && typeof anyRes.message.content === "string") {
        return anyRes.message.content;
      }
      if (typeof anyRes.text === "string") return anyRes.text;
      if (typeof anyRes.content === "string") return anyRes.content;
      if (Array.isArray(anyRes.choices) && anyRes.choices[0]?.message?.content) {
        return String(anyRes.choices[0].message.content);
      }
      return JSON.stringify(res);
    }
    return String(res ?? "");
  } catch (err: any) {
    const msg = String(err?.message ?? err);
    if (msg.includes("402") || msg.toLowerCase().includes("insufficient")) {
      throw new Error(
        "Puter free allowance exceeded. Sign in to Puter or try again later."
      );
    }
    if (msg.includes("429") || msg.toLowerCase().includes("rate")) {
      throw new Error("AI rate limit hit. Wait a moment and try again.");
    }
    throw new Error(`AI request failed: ${msg}`);
  }
}
