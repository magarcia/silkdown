import { describe, it, expect } from "vitest";
import { defaultUrlPolicy, safeUrl } from "../../src/url.js";

describe("defaultUrlPolicy — accepted schemes", () => {
  it("returns http:// URLs unchanged", () => {
    expect(defaultUrlPolicy("http://example.com")).toBe("http://example.com");
  });

  it("returns https:// URLs unchanged, including query strings", () => {
    expect(defaultUrlPolicy("https://example.com/x?y=1")).toBe("https://example.com/x?y=1");
  });

  it("accepts data:image/* URLs (used for inline image rendering)", () => {
    const url = "data:image/png;base64,iVBORw0KGgo=";
    expect(defaultUrlPolicy(url)).toBe(url);
  });

  it("accepts schemeless absolute paths as relative URLs", () => {
    expect(defaultUrlPolicy("/local/path")).toBe("/local/path");
  });

  it("accepts ./relative paths as relative URLs", () => {
    expect(defaultUrlPolicy("./local")).toBe("./local");
  });

  it("accepts bare filenames as relative URLs", () => {
    expect(defaultUrlPolicy("logo.png")).toBe("logo.png");
  });

  it("accepts subdirectory paths as relative URLs", () => {
    expect(defaultUrlPolicy("docs/page.md")).toBe("docs/page.md");
  });

  it("accepts in-document anchors (#fragment) as relative URLs", () => {
    expect(defaultUrlPolicy("#anchor")).toBe("#anchor");
  });
});

describe("defaultUrlPolicy — rejected schemes (XSS surface)", () => {
  it("rejects lowercase javascript: URLs", () => {
    expect(defaultUrlPolicy("javascript:alert(1)")).toBeNull();
  });

  it("rejects mixed-case javascript: URLs (case-insensitive scheme match)", () => {
    expect(defaultUrlPolicy("JaVaScRiPt:alert(1)")).toBeNull();
  });

  it("rejects file:// URLs (local-filesystem disclosure)", () => {
    expect(defaultUrlPolicy("file:///etc/passwd")).toBeNull();
  });

  it("rejects vbscript: URLs (legacy IE-style script execution)", () => {
    expect(defaultUrlPolicy("vbscript:msgbox(1)")).toBeNull();
  });

  it("rejects non-image data: URLs (e.g. data:text/html)", () => {
    expect(defaultUrlPolicy("data:text/html,<script>alert(1)</script>")).toBeNull();
  });

  it("rejects protocol-relative URLs (//host) — could escalate to attacker-controlled origin", () => {
    expect(defaultUrlPolicy("//example.com")).toBeNull();
  });

  it("rejects mailto: URLs (no allowance for mailto by default)", () => {
    expect(defaultUrlPolicy("mailto:test@example.com")).toBeNull();
  });

  it("rejects an empty string", () => {
    expect(defaultUrlPolicy("")).toBeNull();
  });

  it("rejects whitespace-only input", () => {
    expect(defaultUrlPolicy("   ")).toBeNull();
  });
});

describe("safeUrl", () => {
  it("falls back to defaultUrlPolicy when no policy argument is passed", () => {
    expect(safeUrl("https://x"), "https should be accepted by the default policy").toBe(
      "https://x",
    );
    expect(
      safeUrl("javascript:1"),
      "javascript: should be rejected by the default policy",
    ).toBeNull();
  });

  it("delegates to a custom policy and only accepts what that policy accepts", () => {
    const allowFtp = (url: string) => (url.startsWith("ftp://") ? url : null);
    expect(safeUrl("ftp://x", allowFtp), "ftp:// should be accepted by the custom policy").toBe(
      "ftp://x",
    );
    expect(
      safeUrl("https://x", allowFtp),
      "https should be rejected when the custom policy only accepts ftp",
    ).toBeNull();
  });
});
