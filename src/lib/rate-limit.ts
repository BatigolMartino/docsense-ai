/**
 * Simple in-memory rate limiter.
 * Tracks request timestamps per IP and enforces a max number of requests per window.
 */

interface RateLimitEntry {
    timestamps: number[];
}

const store = new Map<string, RateLimitEntry>();

// Clean up stale entries every 5 minutes
const CLEANUP_INTERVAL = 5 * 60 * 1000;
let lastCleanup = Date.now();

function cleanup(windowMs: number) {
    const now = Date.now();
    if (now - lastCleanup < CLEANUP_INTERVAL) return;
    lastCleanup = now;

    for (const [key, entry] of store.entries()) {
        entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);
        if (entry.timestamps.length === 0) {
            store.delete(key);
        }
    }
}

export interface RateLimitConfig {
    /** Maximum number of requests allowed in the window. Default: 10 */
    maxRequests?: number;
    /** Time window in milliseconds. Default: 60000 (1 minute) */
    windowMs?: number;
}

export interface RateLimitResult {
    allowed: boolean;
    /** Number of remaining requests in the current window */
    remaining: number;
    /** Seconds until the oldest request in the window expires */
    retryAfterSeconds: number;
}

/**
 * Check if a request from the given identifier (IP) is allowed.
 */
export function checkRateLimit(
    identifier: string,
    config: RateLimitConfig = {}
): RateLimitResult {
    const { maxRequests = 10, windowMs = 60_000 } = config;
    const now = Date.now();

    cleanup(windowMs);

    let entry = store.get(identifier);
    if (!entry) {
        entry = { timestamps: [] };
        store.set(identifier, entry);
    }

    // Remove timestamps outside the window
    entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);

    if (entry.timestamps.length >= maxRequests) {
        const oldestInWindow = entry.timestamps[0];
        const retryAfterMs = windowMs - (now - oldestInWindow);
        return {
            allowed: false,
            remaining: 0,
            retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
        };
    }

    // Allow the request
    entry.timestamps.push(now);

    return {
        allowed: true,
        remaining: maxRequests - entry.timestamps.length,
        retryAfterSeconds: 0,
    };
}

/**
 * Extract a client identifier from the request headers.
 * Falls back to "anonymous" if no identifying header is found.
 */
export function getClientIdentifier(request: Request): string {
    const forwarded = request.headers.get("x-forwarded-for");
    if (forwarded) {
        return forwarded.split(",")[0].trim();
    }
    const realIp = request.headers.get("x-real-ip");
    if (realIp) {
        return realIp;
    }
    return "anonymous";
}
