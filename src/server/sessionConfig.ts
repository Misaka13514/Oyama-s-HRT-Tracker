/**
 * Shared session lifetime settings for the Worker and session routes.
 *
 * Each issued JWT stays short-lived (`SESSION_JWT_LIFETIME_SECONDS`), while
 * active browsers silently renew it via `POST /api/auth/refresh`. A session
 * remains valid as long as it is used within `SESSION_IDLE_TIMEOUT_SECONDS`.
 */
export const SESSION_JWT_LIFETIME_SECONDS = 7 * 24 * 60 * 60; // 7 days
export const SESSION_IDLE_TIMEOUT_SECONDS = 30 * 24 * 60 * 60; // 30 days

/**
 * SQL predicate for "this session is still live": it has not gone idle.
 * Refreshed JWTs reuse the same `sessions.id`, so liveness follows
 * `last_used_at` rather than the original login `created_at`.
 */
export const LIVE_SESSION_SQL = `last_used_at > ?1 - ${SESSION_IDLE_TIMEOUT_SECONDS}`;
