import { del, get, put } from "@vercel/blob";

// Private Vercel Blob store. Files are never exposed by URL; the server streams them.
export async function putDesignFile(key: string, body: Uint8Array): Promise<void> {
  await put(key, Buffer.from(body), {
    access: "private",
    contentType: "text/html; charset=utf-8",
    addRandomSuffix: false,
    allowOverwrite: false,
  });
}

export async function readDesignFile(key: string): Promise<Uint8Array | null> {
  const result = await get(key, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200) return null;
  const buf = await new Response(result.stream).arrayBuffer();
  return new Uint8Array(buf);
}

export async function deleteDesignFile(key: string): Promise<void> {
  await del(key);
}
