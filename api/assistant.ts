// Vercel Function: POST /api/assistant, the grounded research assistant (ADR 0008). It streams AG-UI
// events over Server-Sent Events. All logic and every check live in server/assistant/handler.ts.
import { handleAssistant } from "../server/assistant/handler.ts";

export const POST = (request: Request) => handleAssistant(request, process.env);
