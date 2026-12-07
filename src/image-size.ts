import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";

const HEAD_TIMEOUT_MS = 4000;
const IMAGE_ACCEPT_ENCODING = "identity";

export function inlineImageSize(url: string): number | undefined {
  const comma = url.indexOf(",");
  if (comma < 0) return undefined;
  const payload = url.slice(comma + 1).trimEnd();
  if (!url.slice(0, comma).toLowerCase().endsWith(";base64")) {
    // Count the literal UTF-8 payload saved by the built-in downloader.
    return new TextEncoder().encode(payload).byteLength;
  }
  const base64 = payload.replace(/[\t\n\f\r ]/g, "");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) return undefined;
  const unpaddedLength = base64.replace(/=+$/, "").length;
  if (unpaddedLength % 4 === 1 || (unpaddedLength !== base64.length && base64.length % 4 !== 0)) {
    return undefined;
  }
  return Math.floor(unpaddedLength * 3 / 4);
}

export function cachedImageSize(image: HTMLImageElement): number | undefined {
  // The native gallery uses the original URL directly in <img src>.
  if (!image.complete || !image.naturalWidth || image.currentSrc !== image.src) return undefined;
  const performance = image.ownerDocument.defaultView?.performance;
  const latest = performance?.getEntriesByName(image.src, "resource").filter(
    (entry) => (entry as PerformanceResourceTiming).initiatorType === "img",
  ).at(-1) as PerformanceResourceTiming | undefined;
  // Resource Timing hides sizes for many cross-origin images. Never use wire
  // bytes, a partial response, or the intrinsic pixel dimensions as a fallback.
  if (latest?.responseStatus !== 200 || latest.decodedBodySize <= 0) return undefined;
  return latest.decodedBodySize;
}

export function headImageSize(
  url: URL,
  signal: AbortSignal,
  ownerWindow: Window,
): Promise<number | undefined> {
  if (signal.aborted || url.username || url.password) return Promise.resolve(undefined);

  return new Promise((resolve) => {
    const request = url.protocol === "https:" ? httpsRequest : httpRequest;
    const connection = request(url, {
      method: "HEAD",
      headers: { "Accept-Encoding": IMAGE_ACCEPT_ENCODING },
      maxHeaderSize: 16 * 1024,
      signal,
    });
    const timer = ownerWindow.setTimeout(() => connection.destroy(), HEAD_TIMEOUT_MS);
    connection.once("response", (response) => {
      const { statusCode, headers } = response;
      // HEAD stays on the exact URL. Unknown encodings, ranges, and negotiated
      // representations cannot tell us the byte count of the original image.
      const vary = headers.vary?.toLowerCase().split(",").map((name) => name.trim());
      const length = headers["content-length"];
      const isOriginal = statusCode === 200
        && headers["content-type"]?.toLowerCase().startsWith("image/")
        && (!headers["content-encoding"] || headers["content-encoding"].toLowerCase() === IMAGE_ACCEPT_ENCODING)
        && !headers["content-range"]
        && (!vary || vary.every((name) => name === "accept-encoding"));
      const bytes = isOriginal && length && /^\d+$/.test(length) ? Number(length) : NaN;
      resolve(Number.isSafeInteger(bytes) ? bytes : undefined);
      response.destroy();
    });
    connection.once("error", () => resolve(undefined));
    connection.once("close", () => {
      ownerWindow.clearTimeout(timer);
      resolve(undefined);
    });
    connection.end();
  });
}
