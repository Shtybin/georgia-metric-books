// Guards for server-side fetches of URLs that staff typed in (link checker).
// The server must never be steered to loopback, private-network or
// cloud-metadata addresses, including through a redirect.

function isPrivateIPv4(host: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

/** True only for http(s) URLs on a public-looking host name and default port. */
export function isSafePublicUrl(raw: string): boolean {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return false;
  if (u.username || u.password) return false;
  if (u.port && u.port !== "80" && u.port !== "443") return false;
  const host = u.hostname.toLowerCase().replace(/\.$/, "");
  if (!host) return false;
  // IPv6 literals and any bare number form (decimal, hex, octal) of an IPv4 address.
  if (host.startsWith("[") || host.includes(":")) return false;
  if (/^[0-9a-fx.]+$/.test(host)) return false;
  if (isPrivateIPv4(host)) return false;
  if (!host.includes(".")) return false;
  if (/(^|\.)(localhost|local|internal|lan|home|corp|intranet|test|invalid|example|onion)$/.test(host)) return false;
  return true;
}

/** Fetches a URL following at most `maxHops` redirects, checking every hop. */
export async function safeFetchStatus(
  url: string,
  method: "HEAD" | "GET",
  timeoutMs = 7000,
  maxHops = 4,
): Promise<{ ok: boolean; status: number }> {
  let current = url;
  for (let hop = 0; hop <= maxHops; hop++) {
    if (!isSafePublicUrl(current)) throw new Error("URL is not allowed");
    const res = await fetch(current, { method, redirect: "manual", signal: AbortSignal.timeout(timeoutMs) });
    const loc = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
    try { await res.body?.cancel(); } catch { /* nothing to release */ }
    if (!loc) return { ok: res.ok, status: res.status };
    current = new URL(loc, current).toString();
  }
  throw new Error("Too many redirects");
}
