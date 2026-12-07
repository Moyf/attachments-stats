import { requestUrl, type RequestUrlResponse } from "obsidian";

const HEAD_TIMEOUT_MS = 4000;
export const MAX_CONCURRENT_HEADS = 4;
// Desktop's native downloader and requestUrl HEAD use the same Electron
// defaults for these dimensions. A missing request header is also a value.
const MATCHED_VARY_FIELDS = new Set(["accept", "accept-encoding", "origin", "user-agent"]);
let activeHeads = 0;

type HeaderRejection = "content-type" | "content-encoding" | "content-range" | "vary" | "content-length";

export type HeadResult =
  | { kind: "estimated"; bytes: number }
  | { kind: "http-status"; status: number }
  | { kind: "rejected-headers"; reasons: HeaderRejection[] }
  | { kind: "not-attempted"; reason: "credentials" | "capacity" }
  | { kind: "timeout" | "connection-error" | "aborted" };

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

export function headImageSize(
  url: URL,
  signal: AbortSignal,
  ownerWindow: Window,
): Promise<HeadResult> {
  if (signal.aborted) return Promise.resolve({ kind: "aborted" });
  if (url.username || url.password) return Promise.resolve({ kind: "not-attempted", reason: "credentials" });
  if (activeHeads >= MAX_CONCURRENT_HEADS) return Promise.resolve({ kind: "not-attempted", reason: "capacity" });

  return new Promise((resolve) => {
    const finish = (result: HeadResult) => {
      ownerWindow.clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      resolve(result);
    };
    const abort = () => finish({ kind: "aborted" });
    const timer = ownerWindow.setTimeout(() => finish({ kind: "timeout" }), HEAD_TIMEOUT_MS);
    signal.addEventListener("abort", abort, { once: true });

    // requestUrl cannot cancel the underlying request. Keep its slot occupied
    // until it settles, even if the dialog has timed out or closed.
    activeHeads++;
    void requestUrl({ url: url.href, method: "HEAD", throw: false })
      .then(validateHead)
      .catch((): HeadResult => ({ kind: "connection-error" }))
      .then((result) => {
        activeHeads--;
        finish(result);
      });
  });
}

function validateHead(response: RequestUrlResponse): HeadResult {
  if (response.status !== 200) return { kind: "http-status", status: response.status };
  const headers = Object.fromEntries(Object.entries(response.headers)
    .map(([name, value]) => [name.toLowerCase(), value]));

  // The downloader writes the decoded body. HEAD still cannot prove what
  // a later GET will return, even when the named request headers match.
  const reasons: HeaderRejection[] = [];
  if (!headers["content-type"]?.trim().toLowerCase().startsWith("image/")) reasons.push("content-type");
  const encoding = headers["content-encoding"]?.trim().toLowerCase();
  if (encoding && encoding !== "identity") reasons.push("content-encoding");
  if ("content-range" in headers) reasons.push("content-range");
  const vary = headers.vary?.toLowerCase().split(",").map((name) => name.trim());
  if (vary?.some((name) => !MATCHED_VARY_FIELDS.has(name))) reasons.push("vary");
  const length = headers["content-length"]?.trim();
  const bytes = length && /^\d+$/.test(length) ? Number(length) : NaN;
  if (!Number.isSafeInteger(bytes)) reasons.push("content-length");
  return reasons.length ? { kind: "rejected-headers", reasons } : { kind: "estimated", bytes };
}
