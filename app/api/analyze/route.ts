import { NextResponse } from "next/server";
import { flattenError } from "zod";
import { extractJsonObject } from "@/lib/extract-json";
import { SYSTEM_PROMPT, USER_INTRO } from "@/lib/prompt";
import { analyzeResponseSchema, MISMATCH_CATEGORY_VALUES } from "@/lib/schema";

const CATEGORY_SET = new Set<string>(MISMATCH_CATEGORY_VALUES);

function normalizeMismatches(input: unknown): unknown {
  if (!input || typeof input !== "object") return input;
  const obj = input as { mismatches?: unknown };
  if (!Array.isArray(obj.mismatches)) return input;
  const cleaned = obj.mismatches.map((raw) => {
    if (!raw || typeof raw !== "object") return raw;
    const m = { ...(raw as Record<string, unknown>) };
    if (typeof m.category === "string") {
      const key = m.category.trim().toLowerCase().replace(/\s+/g, "_");
      if (CATEGORY_SET.has(key)) m.category = key;
    }
    if (typeof m.severity === "string") {
      m.severity = m.severity.trim().toLowerCase();
    }
    return m;
  });
  return { ...obj, mismatches: cleaned };
}

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_BYTES = 6 * 1024 * 1024;
const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp"]);

const DEFAULT_MODEL = "google/gemma-4-31b-it";

function fileToDataUrl(file: File, buffer: Buffer, mime: string): string {
  const b64 = buffer.toString("base64");
  return `data:${mime};base64,${b64}`;
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Server is missing OPENROUTER_API_KEY. Add it to .env.local." },
      { status: 500 },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Could not read form data. Try smaller PNGs or JPEGs." },
      { status: 400 },
    );
  }

  const ref = form.get("reference");
  const impl = form.get("implementation");

  if (!(ref instanceof File) || !(impl instanceof File)) {
    return NextResponse.json(
      { error: "Send two files: reference (Figma export) and implementation (screenshot)." },
      { status: 400 },
    );
  }

  for (const [label, file] of [
    ["reference", ref],
    ["implementation", impl],
  ] as const) {
    if (!ALLOWED.has(file.type)) {
      return NextResponse.json(
        { error: `${label} must be PNG, JPEG, or WebP. Got: ${file.type || "unknown"}` },
        { status: 400 },
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: `${label} is too large. Max about ${MAX_BYTES / (1024 * 1024)}MB per image.` },
        { status: 400 },
      );
    }
  }

  const refBuf = Buffer.from(await ref.arrayBuffer());
  const implBuf = Buffer.from(await impl.arrayBuffer());
  const refUrl = fileToDataUrl(ref, refBuf, ref.type);
  const implUrl = fileToDataUrl(impl, implBuf, impl.type);

  const model = process.env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL;
  const referer =
    process.env.OPENROUTER_HTTP_REFERER?.trim() || "http://localhost:3000";

  const body = {
    model,
    temperature: 0.2,
    max_tokens: 4096,
    messages: [
      { role: "system" as const, content: SYSTEM_PROMPT },
      {
        role: "user" as const,
        content: [
          { type: "text" as const, text: USER_INTRO },
          { type: "image_url" as const, image_url: { url: refUrl } },
          { type: "image_url" as const, image_url: { url: implUrl } },
        ],
      },
    ],
  };

  let res: Response;
  try {
    res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": referer,
        "X-Title": "Figma vs build checker",
      },
      body: JSON.stringify(body),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Network error";
    return NextResponse.json({ error: `OpenRouter request failed: ${msg}` }, { status: 502 });
  }

  if (!res.ok) {
    const errText = await res.text();
    return NextResponse.json(
      { error: `OpenRouter error ${res.status}: ${errText.slice(0, 2000)}` },
      { status: 502 },
    );
  }

  type ORChoice = { message?: { content?: string | Array<{ type?: string; text?: string }> } };
  type ORJson = { choices?: ORChoice[] };

  let json: ORJson;
  try {
    json = (await res.json()) as ORJson;
  } catch {
    return NextResponse.json({ error: "OpenRouter returned non-JSON." }, { status: 502 });
  }

  const content = json.choices?.[0]?.message?.content;
  let text: string;
  if (typeof content === "string") {
    text = content;
  } else if (Array.isArray(content)) {
    text = content
      .map((p) => (p && typeof p.text === "string" ? p.text : ""))
      .join("");
  } else {
    return NextResponse.json({ error: "No text content from model." }, { status: 502 });
  }

  let parsed: unknown;
  try {
    parsed = extractJsonObject(text);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "parse error";
    return NextResponse.json(
      {
        error: `Model did not return valid JSON. (${msg})`,
        rawPreview: text.slice(0, 1500),
      },
      { status: 502 },
    );
  }

  const safe = analyzeResponseSchema.safeParse(normalizeMismatches(parsed));
  if (!safe.success) {
    return NextResponse.json(
      {
        error: "JSON from model did not match the expected shape.",
        issues: flattenError(safe.error),
        rawPreview: text.slice(0, 1500),
      },
      { status: 502 },
    );
  }

  return NextResponse.json(safe.data);
}
