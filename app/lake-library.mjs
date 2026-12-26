// A normal deployment serves an opaque gzip file. A CDN may have already
// decompressed the body. Older browsers can use Three's bundled fallback.
export async function decodeLibrary(input, Decoder = globalThis.DecompressionStream) {
  let bytes = new Uint8Array(input);
  if (bytes[0] === 31 && bytes[1] === 139) {
    if (Decoder) {
      const stream = new Blob([bytes]).stream().pipeThrough(new Decoder("gzip"));
      bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    } else {
      const { gunzipSync } = await import("three/examples/jsm/libs/fflate.module.js");
      bytes = gunzipSync(bytes);
    }
  }
  const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (
    bytes.length < 20 ||
    header.getUint32(0, true) !== 0x46546c67 ||
    header.getUint32(4, true) !== 2 ||
    header.getUint32(8, true) !== bytes.length
  )
    throw Error("Incomplete West Lake library");
  return bytes.buffer.byteLength === bytes.length ? bytes.buffer : bytes.slice().buffer;
}
export async function fetchModel(url, signal) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal.aborted) abort();
  signal.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, 30000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw Error("West Lake library " + response.status);
    return await response.arrayBuffer();
  } finally {
    signal.removeEventListener("abort", abort);
    clearTimeout(timer);
  }
}
export async function loadLibrary(signal) {
  return decodeLibrary(await fetchModel("/hangzhou/lake-kit.bin?v=lake-10", signal));
}
