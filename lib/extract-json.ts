/**
 * Pull JSON out of model text (plain JSON, or fenced ```json blocks).
 */
export function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fence = /^```(?:json)?\s*([\s\S]*?)```/im.exec(trimmed);
  if (fence) {
    return JSON.parse(fence[1].trim());
  }
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new Error("No JSON object found in model output.");
  }
  return JSON.parse(trimmed.slice(start, end + 1));
}
