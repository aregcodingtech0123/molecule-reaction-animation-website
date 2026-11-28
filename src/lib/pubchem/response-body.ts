import { PubChemError } from "./errors";

/**
 * Bounded reading of a PubChem response body. Same approach as src/lib/http/limited-body.ts (which reads
 * *request* bodies for the BFF routes): refuse a declared Content-Length over the cap without reading, and stop
 * reading (cancel the stream) as soon as a streamed body passes it.
 */
export async function readResponseBodyWithLimit(response: Response, limitBytes: number): Promise<Uint8Array> {
  const declared = response.headers.get("content-length");
  if (declared !== null && Number(declared) > limitBytes) {
    await response.body?.cancel().catch(() => undefined);
    throw new PubChemError("RESPONSE_TOO_LARGE", `PubChem response exceeds ${limitBytes} bytes.`, {
      httpStatus: response.status,
    });
  }
  if (!response.body) return new Uint8Array();

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limitBytes) {
      await reader.cancel().catch(() => undefined);
      throw new PubChemError("RESPONSE_TOO_LARGE", `PubChem response exceeds ${limitBytes} bytes.`, {
        httpStatus: response.status,
      });
    }
    chunks.push(value);
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}
