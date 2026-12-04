// Bytes of inline JavaScript in one HTML page. Parsed as HTML, not matched with a regex, so odd closing
// tags (</script >), comments and attribute quoting behave as they do in a browser. Only <script>
// elements without a src whose type is empty, text/javascript, application/javascript or module count;
// JSON-LD and other data blocks do not.
import { parseHTML } from "linkedom";

const JS_TYPE_RE = /^(|text\/javascript|application\/javascript|module)$/i;

export function inlineJsBytes(html) {
  const { document } = parseHTML(html);
  let total = 0;
  for (const script of document.querySelectorAll("script")) {
    if (script.hasAttribute("src")) continue;
    if (!JS_TYPE_RE.test((script.getAttribute("type") ?? "").trim())) continue;
    total += Buffer.byteLength(script.textContent, "utf8");
  }
  return total;
}
