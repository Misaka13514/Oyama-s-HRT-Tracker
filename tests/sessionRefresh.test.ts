import { SignJWT, jwtVerify } from 'jose';
import { describe, expect, it } from 'vitest';
import worker, { type Env } from '../src/server/worker';
import {
    LIVE_SESSION_SQL,
    SESSION_IDLE_TIMEOUT_SECONDS,
    SESSION_JWT_LIFETIME_SECONDS,
} from '../src/server/sessionConfig';
import { tokenExpiryMs } from '../src/services/auth';

const JWT_SECRET = 'Q9vR2mK7xL4pW8nC3bF6hJ1dT5gY0zAa';

const makeEnv = (lastUsedAt: number, onUpdate?: (ts: number, sid: string) => void) =>
    ({
        JWT_SECRET,
        DB: {
            prepare(sql: string) {
                return {
                    bind(...args: unknown[]) {
                        return {
                            first: async () => {
                                if (sql.includes('FROM sessions WHERE id')) return { last_used_at: lastUsedAt };
                                return null;
                            },
                            all: async () => ({ results: [] }),
                            run: async () => {
                                if (sql.includes('UPDATE sessions SET last_used_at')) {
                                    onUpdate?.(Number(args[0]), String(args[1]));
                                }
                                return { meta: { changes: 1 } };
                            },
                        };
                    },
                };
            },
        },
        ASSETS: { fetch: async () => new Response('ok') },
    }) as unknown as Env;

const ctx = { waitUntil: () => {} } as unknown as ExecutionContext;

const sign = (claims: Record<string, unknown>, expSec: number) =>
    new SignJWT(claims)
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime(expSec)
        .sign(new TextEncoder().encode(JWT_SECRET));

describe('sliding session refresh', () => {
    it('uses last_used_at rather than created_at for LIVE_SESSION_SQL', () => {
        expect(LIVE_SESSION_SQL).not.toContain('created_at');
        expect(LIVE_SESSION_SQL).toContain(`last_used_at > ?1 - ${SESSION_IDLE_TIMEOUT_SECONDS}`);
    });

    it('renews an active user JWT with the same sid and updates last_used_at', async () => {
        const now = Math.floor(Date.now() / 1000);
        const token = await sign({ sub: 'u1', username: 'alice', role: 'user', sid: 'sid-123' }, now + 600);
        let updatedSid: string | null = null;
        const env = makeEnv(now - 3600, (_ts, sid) => {
            updatedSid = sid;
        });

        const res = await worker.fetch(
            new Request('https://example.com/api/auth/refresh', {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
            }),
            env,
            ctx,
        );

        expect(res.status).toBe(200);
        const body = (await res.json()) as { token: string; expiresAt: number };
        const { payload } = await jwtVerify(body.token, new TextEncoder().encode(JWT_SECRET));
        expect(payload.sub).toBe('u1');
        expect(payload.username).toBe('alice');
        expect(payload.role).toBe('user');
        expect(payload.sid).toBe('sid-123');
        expect(body.expiresAt).toBeGreaterThanOrEqual(now + SESSION_JWT_LIFETIME_SECONDS - 5);
        expect(updatedSid).toBe('sid-123');
    });

    it('rejects refreshing an idle-expired session', async () => {
        const now = Math.floor(Date.now() / 1000);
        const token = await sign({ sub: 'u1', username: 'alice', role: 'user', sid: 'sid-old' }, now + 600);
        const env = makeEnv(now - SESSION_IDLE_TIMEOUT_SECONDS - 60);

        const res = await worker.fetch(
            new Request('https://example.com/api/auth/refresh', {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
            }),
            env,
            ctx,
        );

        expect(res.status).toBe(401);
        expect(res.headers.get('X-Session-Invalid')).toBe('1');
    });

    it('refuses to refresh f2f-scoped tokens', async () => {
        const now = Math.floor(Date.now() / 1000);
        const token = await sign(
            { sub: 'u1', username: 'alice', role: 'user', sid: 'sid-f2f', scope: 'f2f' },
            now + 600,
        );
        const env = makeEnv(now - 60);

        const res = await worker.fetch(
            new Request('https://example.com/api/auth/refresh', {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
            }),
            env,
            ctx,
        );

        expect(res.status).toBe(403);
    });

    it('reads exp claim as milliseconds in tokenExpiryMs', async () => {
        const now = Math.floor(Date.now() / 1000);
        const token = await sign({ sub: 'u1', role: 'user', sid: 's' }, now + 3600);
        expect(tokenExpiryMs(token)).toBe((now + 3600) * 1000);
        expect(tokenExpiryMs('not-a-jwt')).toBeNull();
        expect(tokenExpiryMs(null)).toBeNull();
    });
});
