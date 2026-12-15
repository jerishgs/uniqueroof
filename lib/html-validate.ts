const MAX_BYTES = Number(process.env.MAX_UPLOAD_MB ?? 25) * 1024 * 1024;

export type ValidationResult = { ok: true; text: string } | { ok: false; error: string };

/**
 * Validates an uploaded design file. This is a gate, not a sanitiser: the HTML
 * contains JavaScript by design, so safety comes from serving it isolated
 * (sandboxed iframe + strict CSP), never from content inspection alone.
 */
export function validateDesignHtml(file: { name: string; size: number; type: string }, bytes: Uint8Array): ValidationResult {
  if (!/\.html?$/i.test(file.name)) return { ok: false, error: "Only .html files are accepted" };
  if (bytes.byteLength === 0) return { ok: false, error: "File is empty" };
  if (bytes.byteLength > MAX_BYTES) return { ok: false, error: `File exceeds ${MAX_BYTES / 1024 / 1024} MB limit` };
  if (file.type && !["text/html", "application/octet-stream", ""].includes(file.type)) {
    return { ok: false, error: "Unexpected MIME type" };
  }
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return { ok: false, error: "File is not valid UTF-8 text" };
  }
  const head = text.replace(/^﻿/, "").trimStart().slice(0, 200).toLowerCase();
  if (!head.startsWith("<!doctype html") && !head.startsWith("<html")) {
    return { ok: false, error: "File does not look like an HTML document" };
  }
  if (!/<html[\s>]/i.test(text) || !/<body[\s>]/i.test(text)) {
    return { ok: false, error: "HTML must contain <html> and <body> elements" };
  }
  if (/<\?php|<%[=\s]/i.test(text)) return { ok: false, error: "Server-side template code is not allowed" };
  return { ok: true, text };
}

export const MAX_UPLOAD_BYTES = MAX_BYTES;
