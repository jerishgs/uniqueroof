import { test } from "node:test";
import assert from "node:assert/strict";
import { makeSlug, makeStorageKey, assertStrongPassword, escapeHtml } from "../../lib/security.ts";
import { validateDesignHtml } from "../../lib/html-validate.ts";

test("slugs are lowercase, non-sequential, and include a random suffix", () => {
  const a = makeSlug("Kwality Coil Products");
  const b = makeSlug("Kwality Coil Products");
  assert.match(a, /^kwality-coil-products-[a-z2-9]{8}$/);
  assert.notEqual(a, b);
});

test("storage keys are random and never contain user input", () => {
  const k = makeStorageKey();
  assert.match(k, /^models\/[0-9a-f]{48}\.html$/);
});

test("password policy enforces length and character classes", () => {
  assert.throws(() => assertStrongPassword("Short1"));
  assert.throws(() => assertStrongPassword("alllowercase123"));
  assert.doesNotThrow(() => assertStrongPassword("GoodPassword123"));
});

test("escapeHtml neutralises markup", () => {
  assert.equal(escapeHtml(`<img src=x onerror="a">`), "&lt;img src=x onerror=&quot;a&quot;&gt;");
});

const enc = (s: string) => new TextEncoder().encode(s);
const meta = (name: string, size: number, type = "text/html") => ({ name, size, type });

test("accepts a well-formed design file", () => {
  const html = "<!DOCTYPE html><html><body><canvas></canvas></body></html>";
  assert.equal(validateDesignHtml(meta("a.html", html.length), enc(html)).ok, true);
});

test("rejects non-html extensions", () => {
  const html = "<!DOCTYPE html><html><body></body></html>";
  const r = validateDesignHtml(meta("a.exe", html.length), enc(html));
  assert.equal(r.ok, false);
});

test("rejects files that are not HTML documents", () => {
  const r = validateDesignHtml(meta("a.html", 10), enc("MZ\u0000\u0000binary"));
  assert.equal(r.ok, false);
});

test("rejects server-side template code", () => {
  const html = "<!DOCTYPE html><html><body><?php echo 1; ?></body></html>";
  assert.equal(validateDesignHtml(meta("a.html", html.length), enc(html)).ok, false);
});

test("rejects empty and invalid UTF-8", () => {
  assert.equal(validateDesignHtml(meta("a.html", 0), new Uint8Array()).ok, false);
  const bad = new Uint8Array([0x3c, 0x68, 0x74, 0x6d, 0x6c, 0x3e, 0xff, 0xfe, 0x3c, 0x62, 0x6f, 0x64, 0x79, 0x3e]);
  assert.equal(validateDesignHtml(meta("a.html", bad.length), bad).ok, false);
});

test("rejects oversize files", () => {
  const big = new Uint8Array(26 * 1024 * 1024);
  assert.equal(validateDesignHtml(meta("a.html", big.length), big).ok, false);
});
