// Per-IP sliding-window limiter on Upstash Redis (Vercel Marketplace). It FAILS CLOSED: when the
// Upstash settings are missing, the limiter answers "unconfigured" and the caller must refuse the
// request (503), so a missing setting can never run up Gemini costs or open the login to brute force.
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export type LimitResult = "ok" | "limited" | "unconfigured";
export type Limiter = (ip: string) => Promise<LimitResult>;
type Env = Record<string, string | undefined>;

/** The Upstash pair, under either its own names or the Marketplace's `KV_REST_API_*` names. */
function upstashSettings(env: Env) {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

/** `name` keeps each route's counters apart: "assistant" or "login". */
export function createLimiter(
  env: Env,
  { name, limit, windowSeconds }: { name: string; limit: number; windowSeconds: number },
): Limiter {
  const settings = upstashSettings(env);
  if (!settings) return async () => "unconfigured";
  const limiter = new Ratelimit({
    redis: new Redis(settings),
    limiter: Ratelimit.slidingWindow(limit, `${windowSeconds} s`),
    prefix: `rl:${name}`,
    analytics: false,
  });
  return async (ip) => {
    try {
      return (await limiter.limit(ip)).success ? "ok" : "limited";
    } catch {
      // Redis unreachable: refuse rather than run unlimited.
      return "unconfigured";
    }
  };
}

export const ASSISTANT_LIMIT = { name: "assistant", limit: 10, windowSeconds: 60 };
export const LOGIN_LIMIT = { name: "login", limit: 5, windowSeconds: 60 };

/** True when the Upstash settings are present (the health check hides the assistant otherwise). */
export const limiterConfigured = (env: Env) => upstashSettings(env) !== null;
