import { describe, expect, it } from "vitest";
import { inlineJsBytes } from "../scripts/inline-js-bytes.mjs";

// The 15 KB inline-JS budget counts only inline scripts a browser would run as JavaScript.
const page = (body: string) =>
  `<!doctype html><html><head><title>t</title></head><body>${body}</body></html>`;

describe("inlineJsBytes", () => {
  it("counts an inline classic script", () => {
    expect(inlineJsBytes(page("<script>let a=1;</script>"))).toBe(8);
  });
  it("counts type=module and the JavaScript MIME types, in any letter case", () => {
    expect(inlineJsBytes(page('<script type="module">abc</script>'))).toBe(3);
    expect(inlineJsBytes(page('<script TYPE="Module">abc</script>'))).toBe(3);
    expect(inlineJsBytes(page('<script type="text/javascript">ab</script>'))).toBe(2);
    expect(inlineJsBytes(page("<script type='application/javascript'>a</script>"))).toBe(1);
  });
  it("ignores an external script, even with a body", () => {
    expect(inlineJsBytes(page('<script src="/a.js"></script>'))).toBe(0);
    expect(inlineJsBytes(page('<script type="module" src="/a.js">ignored</script>'))).toBe(0);
  });
  it("ignores JSON-LD and other non-JavaScript types", () => {
    expect(inlineJsBytes(page('<script type="application/ld+json">{"a":1}</script>'))).toBe(0);
    expect(inlineJsBytes(page('<script type="importmap">{}</script>'))).toBe(0);
    expect(inlineJsBytes(page('<script type="text/template"><p>x</p></script>'))).toBe(0);
  });
  it("accepts a closing tag with trailing whitespace or attributes", () => {
    expect(inlineJsBytes(page("<script>abcd</script >"))).toBe(4);
    expect(inlineJsBytes(page("<script>abcd</script foo>"))).toBe(4);
  });
  it("does not count a script inside an HTML comment", () => {
    expect(inlineJsBytes(page("<!-- <script>abcdef</script> -->"))).toBe(0);
  });
  it("sums several scripts and counts UTF-8 bytes", () => {
    expect(inlineJsBytes(page("<script>é</script><script>ab</script>"))).toBe(4);
  });
});
