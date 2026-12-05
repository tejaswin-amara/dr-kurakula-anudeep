// Vercel Function: GET /api/assistant/health. The browser asks once per session and hides every Ask
// entry point unless `enabled` is true (key set, rate limiter configured).
import { handleHealth } from "../../server/assistant/handler.ts";

export const GET = (request: Request) => handleHealth(request, process.env);
