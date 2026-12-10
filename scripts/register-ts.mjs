// Lets plain Node (type stripping) load the admin code, whose imports end in ".js" because Vercel's
// function compiler resolves those (a ".ts" specifier fails there with ERR_MODULE_NOT_FOUND).
// Use: node --import ./scripts/register-ts.mjs <script>
import { register } from "node:module";

register("./ts-js-hooks.mjs", import.meta.url);
