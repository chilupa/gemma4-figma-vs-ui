"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { AnalyzeResponse, Mismatch, MismatchCategory } from "@/lib/schema";
import { MISMATCH_CATEGORY_VALUES } from "@/lib/schema";

type ApiErrorBody = { error?: string; rawPreview?: string };

const severities = ["low", "medium", "high"] as const;

const severityBadgeClass: Record<(typeof severities)[number], string> = {
  high: "bg-red-100 text-red-900 ring-1 ring-red-200/90",
  medium: "bg-amber-100 text-amber-950 ring-1 ring-amber-200/90",
  low: "bg-sky-100 text-sky-900 ring-1 ring-sky-200/90",
};

export default function Home() {
  const [reference, setReference] = useState<File | null>(null);
  const [implementation, setImplementation] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rawPreview, setRawPreview] = useState<string | null>(null);
  const [data, setData] = useState<AnalyzeResponse | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<
    MismatchCategory | "all"
  >("all");
  const [severityFilter, setSeverityFilter] = useState<
    (typeof severities)[number] | "all"
  >("all");

  const refUrl = useMemo(() => {
    if (!reference) return null;
    return URL.createObjectURL(reference);
  }, [reference]);

  const implUrl = useMemo(() => {
    if (!implementation) return null;
    return URL.createObjectURL(implementation);
  }, [implementation]);

  useEffect(() => {
    return () => {
      if (refUrl) URL.revokeObjectURL(refUrl);
    };
  }, [refUrl]);

  useEffect(() => {
    return () => {
      if (implUrl) URL.revokeObjectURL(implUrl);
    };
  }, [implUrl]);

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.mismatches.filter((m) => {
      if (categoryFilter !== "all" && m.category !== categoryFilter)
        return false;
      if (severityFilter !== "all" && m.severity !== severityFilter)
        return false;
      return true;
    });
  }, [data, categoryFilter, severityFilter]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<MismatchCategory, number>();
    if (!data) return counts;
    for (const m of data.mismatches) {
      counts.set(m.category, (counts.get(m.category) ?? 0) + 1);
    }
    return counts;
  }, [data]);

  const availableCategories = useMemo(
    () =>
      MISMATCH_CATEGORY_VALUES.filter((c) => (categoryCounts.get(c) ?? 0) > 0),
    [categoryCounts],
  );

  useEffect(() => {
    if (
      categoryFilter !== "all" &&
      (categoryCounts.get(categoryFilter) ?? 0) === 0
    ) {
      setCategoryFilter("all");
    }
  }, [categoryFilter, categoryCounts]);

  const runAnalyze = useCallback(async () => {
    setError(null);
    setRawPreview(null);
    setData(null);
    if (!reference || !implementation) {
      setError(
        "Pick both images first: Figma export, then the live screenshot.",
      );
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.set("reference", reference);
      fd.set("implementation", implementation);
      const res = await fetch("/api/analyze", { method: "POST", body: fd });
      const body = (await res.json()) as AnalyzeResponse & ApiErrorBody;
      if (!res.ok) {
        setError(body.error || `Something went wrong (${res.status}).`);
        if (body.rawPreview) setRawPreview(body.rawPreview);
        return;
      }
      if (!Array.isArray(body.mismatches)) {
        setError("Unexpected response from server.");
        return;
      }
      setData({ mismatches: body.mismatches });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network hiccup. Try again?");
    } finally {
      setLoading(false);
    }
  }, [reference, implementation]);

  return (
    <div className="min-h-full bg-zinc-100 text-zinc-900">
      <main className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-10">
        <header className="space-y-3">
          <h1 className="text-2xl font-semibold tracking-tight">
            Figma vs build
          </h1>
          <div className="max-w-2xl space-y-2 text-sm leading-relaxed text-zinc-600">
            <p>
              Upload your Figma frame export and a screenshot of what you
              shipped.
            </p>
            <p>
              Gemma 4 on OpenRouter reads both images and lists mismatches:
              spacing, type, color, and the rest.
            </p>
            <div className="rounded-md border border-amber-200/80 bg-amber-50/90 px-3 py-2 text-zinc-800">
              <p className="font-medium text-amber-950">Heads up</p>
              <ul className="mt-1.5 list-inside list-disc space-y-0.5 text-zinc-700">
                <li>Different zoom can trip the model.</li>
                <li>
                  Light vs dark mode can look like a mismatch when it is not.
                </li>
                <li>
                  Try to match the frame when you capture so you get fewer false
                  alarms.
                </li>
              </ul>
            </div>
          </div>
        </header>

        <section className="grid gap-6 md:grid-cols-2">
          <label className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
            <span className="text-sm font-medium">
              1. Figma export (reference)
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="text-sm file:mr-3 file:rounded file:border-0 file:bg-zinc-900 file:px-3 file:py-1.5 file:text-sm file:text-white"
              onChange={(e) => setReference(e.target.files?.[0] ?? null)}
            />
            {refUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={refUrl}
                alt="Reference preview"
                className="mt-2 max-h-56 w-full rounded border border-zinc-100 object-contain"
              />
            ) : (
              <p className="text-xs text-zinc-500">
                PNG or JPEG from Figma works great.
              </p>
            )}
          </label>

          <label className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
            <span className="text-sm font-medium">2. Live UI screenshot</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="text-sm file:mr-3 file:rounded file:border-0 file:bg-zinc-900 file:px-3 file:py-1.5 file:text-sm file:text-white"
              onChange={(e) => setImplementation(e.target.files?.[0] ?? null)}
            />
            {implUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={implUrl}
                alt="Implementation preview"
                className="mt-2 max-h-56 w-full rounded border border-zinc-100 object-contain"
              />
            ) : (
              <p className="text-xs text-zinc-500">
                Grab the same viewport if you can.
              </p>
            )}
          </label>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void runAnalyze()}
            disabled={loading}
            aria-busy={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <svg
                  className="h-4 w-4 animate-spin text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-90"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                  />
                </svg>
                <span>Running check…</span>
              </>
            ) : (
              <span>Run check</span>
            )}
          </button>
        </div>

        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            <p className="font-medium">Uh oh</p>
            <p className="mt-1">{error}</p>
            {rawPreview ? (
              <pre className="mt-3 max-h-40 overflow-auto rounded bg-white p-2 text-xs text-zinc-700">
                {rawPreview}
              </pre>
            ) : null}
          </div>
        ) : null}

        {data ? (
          <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="cat"
                  className="text-xs font-medium text-zinc-500"
                >
                  Category
                </label>
                <select
                  id="cat"
                  className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm disabled:bg-zinc-50 disabled:text-zinc-400"
                  value={categoryFilter}
                  disabled={availableCategories.length === 0}
                  onChange={(e) =>
                    setCategoryFilter(
                      e.target.value as MismatchCategory | "all",
                    )
                  }
                >
                  <option value="all">
                    All ({data.mismatches.length})
                  </option>
                  {availableCategories.map((c) => (
                    <option key={c} value={c}>
                      {c.replace(/_/g, " ")} ({categoryCounts.get(c) ?? 0})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="sev"
                  className="text-xs font-medium text-zinc-500"
                >
                  Severity
                </label>
                <select
                  id="sev"
                  className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm"
                  value={severityFilter}
                  onChange={(e) =>
                    setSeverityFilter(
                      e.target.value as (typeof severities)[number] | "all",
                    )
                  }
                >
                  <option value="all">All</option>
                  {severities.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-sm text-zinc-600">
                {filtered.length} of {data.mismatches.length} shown
              </p>
            </div>

            {filtered.length === 0 ? (
              <p className="text-sm text-zinc-600">
                {data.mismatches.length === 0
                  ? "No mismatches reported. Either it is a clean match or the images were too different to compare."
                  : "Nothing matches those filters. Try setting both to All."}
              </p>
            ) : (
              <ul className="divide-y divide-zinc-100">
                {filtered.map((m: Mismatch, i: number) => (
                  <li key={`${m.summary}-${i}`} className="py-3 first:pt-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-medium uppercase ${severityBadgeClass[m.severity]}`}
                      >
                        {m.severity}
                      </span>
                      <span className="text-xs text-zinc-500">
                        {m.category.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="mt-1 font-medium text-zinc-900">
                      {m.summary}
                    </p>
                    <p className="mt-1 text-sm text-zinc-700">{m.detail}</p>
                    {m.suggestedFix ? (
                      <p className="mt-1 text-sm text-zinc-600">
                        <span className="font-medium text-zinc-800">
                          Fix idea:{" "}
                        </span>
                        {m.suggestedFix}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}
      </main>
    </div>
  );
}
