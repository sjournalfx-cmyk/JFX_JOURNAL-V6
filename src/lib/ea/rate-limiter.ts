
/**
 * API Rate Limiter
 * Simple in-memory token bucket implementation to protect EA endpoints.
 * Note: In a serverless/multi-instance environment, this should be replaced with Redis.
 */

type RateLimitConfig = {
    windowMs: number;
    maxRequests: number;
};

type ClientRecord = {
    tokens: number;
    lastRefill: number;
};

// Configuration
const DEFAULT_CONFIG: RateLimitConfig = {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 60,     // 60 requests per minute (1 per second)
};

const IP_LIMIT_CONFIG: RateLimitConfig = {
    windowMs: 60 * 1000,
    maxRequests: 120,    // 120 requests per minute per IP
};

// In-memory stores
const syncKeyStore = new Map<string, ClientRecord>();
const ipStore = new Map<string, ClientRecord>();

// Cleanup interval (every 5 minutes)
setInterval(() => {
    const now = Date.now();

    // Cleanup sync key store
    for (const [key, record] of syncKeyStore.entries()) {
        if (now - record.lastRefill > DEFAULT_CONFIG.windowMs * 2) {
            syncKeyStore.delete(key);
        }
    }

    // Cleanup IP store
    for (const [key, record] of ipStore.entries()) {
        if (now - record.lastRefill > IP_LIMIT_CONFIG.windowMs * 2) {
            ipStore.delete(key);
        }
    }
}, 5 * 60 * 1000);

/**
 * Check if a request is allowed based on token bucket algorithm
 */
function checkLimit(store: Map<string, ClientRecord>, key: string, config: RateLimitConfig): boolean {
    const now = Date.now();
    let record = store.get(key);

    if (!record) {
        record = {
            tokens: config.maxRequests,
            lastRefill: now,
        };
        store.set(key, record);
    }

    // Refill tokens based on time passed
    const timePassed = now - record.lastRefill;
    const tokensToAdd = Math.floor(timePassed * (config.maxRequests / config.windowMs));

    if (tokensToAdd > 0) {
        record.tokens = Math.min(config.maxRequests, record.tokens + tokensToAdd);
        record.lastRefill = now;
    }

    // Consume token
    if (record.tokens >= 1) {
        record.tokens -= 1;
        return true;
    }

    return false;
}

/**
 * Main rate limiter function
 * Returns true if request is allowed, false if blocked
 */
export function isRateLimited(ip: string, syncKey?: string | null): { limited: boolean; reason?: string } {
    // Check IP limit first
    if (!checkLimit(ipStore, ip, IP_LIMIT_CONFIG)) {
        return { limited: true, reason: 'IP rate limit exceeded' };
    }

    // Check Sync Key limit if provided
    if (syncKey) {
        if (!checkLimit(syncKeyStore, syncKey, DEFAULT_CONFIG)) {
            return { limited: true, reason: 'Sync key rate limit exceeded' };
        }
    }

    return { limited: false };
}

/**
 * Get current usage stats for debugging/headers
 */
export function getRateLimitStats(key: string, isIp: boolean = false) {
    const store = isIp ? ipStore : syncKeyStore;
    const config = isIp ? IP_LIMIT_CONFIG : DEFAULT_CONFIG;
    const record = store.get(key);

    return {
        remaining: record ? Math.floor(record.tokens) : config.maxRequests,
        limit: config.maxRequests,
        reset: record ? record.lastRefill + config.windowMs : Date.now() + config.windowMs,
    };
}
