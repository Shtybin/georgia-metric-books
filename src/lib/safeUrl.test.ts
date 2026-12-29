import { describe, expect, it } from "vitest";
import { isSafePublicUrl } from "./safeUrl";

describe("isSafePublicUrl", () => {
  it("allows ordinary public archive links", () => {
    for (const u of ["https://archive.gov.ge/ge/page/1", "http://www.familysearch.org/search?q=1", "https://xn--80aa.xn--p1ai/x"]) {
      expect(isSafePublicUrl(u), u).toBe(true);
    }
  });
  it("rejects internal, loopback and metadata targets", () => {
    for (const u of [
      "http://localhost/admin", "http://127.0.0.1/", "http://10.0.0.5/", "http://192.168.1.1/", "http://172.16.0.1/",
      "http://169.254.169.254/latest/meta-data/", "http://[::1]/", "http://2130706433/", "http://0x7f000001/",
      "http://017700000001/", "http://db.internal/", "http://intranet/", "http://service.local/",
      "https://user:pass@archive.gov.ge/", "https://archive.gov.ge:8443/", "ftp://archive.gov.ge/", "file:///etc/passwd", "not a url",
    ]) {
      expect(isSafePublicUrl(u), u).toBe(false);
    }
  });
});
