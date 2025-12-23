
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isRateLimited } from '@/lib/ea/rate-limiter';
import { eaEvents } from '@/lib/ea/events';
import { logger } from '@/lib/logger';
import { supabaseAdmin } from '@/lib/supabase/server';

/**
 * Robust EA webhook endpoint that persists data to Supabase.
 */

// Maximum age for session data (24 hours)
const MAX_SESSION_AGE_MS = 24 * 60 * 60 * 1000;

// Schema Definitions
const TradeSchema = z.object({
  ticket: z.number().int().positive(),
  symbol: z.string().min(1).max(50),
  type: z.enum(['Buy', 'Sell']),
  openTime: z.string(),
  closeTime: z.string().optional(),
  profit: z.number(),
  commission: z.number().optional().default(0),
  swap: z.number().optional().default(0),
  lots: z.number().positive(),
  openPrice: z.number().optional(),
  closePrice: z.number().optional(),
  comment: z.string().max(500).optional(),
});

const AccountSchema = z.object({
  login: z.number().int(),
  name: z.string().max(100),
  server: z.string().max(100),
  currency: z.string().length(3),
  leverage: z.number().int().positive(),
  balance: z.number(),
  equity: z.number(),
  isReal: z.boolean().or(z.string().transform((val) => val === 'true')),
});

const OpenPositionSchema = z.object({
  ticket: z.number().int().positive(),
  symbol: z.string().min(1).max(50),
  type: z.enum(['Buy', 'Sell']),
  openTime: z.string(),
  openPrice: z.number(),
  currentPrice: z.number(),
  sl: z.number(),
  tp: z.number(),
  lots: z.number().positive(),
  swap: z.number(),
  profit: z.number(),
  comment: z.string().max(500).optional(),
});

const PayloadSchema = z.object({
  trades: z.array(TradeSchema).default([]),
  account: AccountSchema.nullable().optional(),
  openPositions: z.array(OpenPositionSchema).default([]),
  isHeartbeat: z.boolean().optional(),
});

type SessionStats = {
  totalSyncs: number;
  successfulSyncs: number;
  failedSyncs: number;
  lastLatency: number;
  dataVolume: number;
};

type SessionEntry = {
  trades: z.infer<typeof TradeSchema>[];
  account: z.infer<typeof AccountSchema> | null | undefined;
  openPositions: z.infer<typeof OpenPositionSchema>[];
  lastUpdated: number;
  lastHeartbeat: number;
  lastIp: string | null;
  stats: SessionStats;
};

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Sync-Key, sync-key',
  'Access-Control-Max-Age': '86400',
};

/**
 * Safely reads a specific session from Supabase
 */
async function readSession(syncKey: string): Promise<SessionEntry | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from('ea_sessions')
      .select('*')
      .eq('syncKey', syncKey)
      .single();

    if (error || !data) return null;

    const entry = data.data as SessionEntry;

    // Ensure stats object exists
    if (!entry.stats) {
      entry.stats = {
        totalSyncs: 0,
        successfulSyncs: 0,
        failedSyncs: 0,
        lastLatency: 0,
        dataVolume: 0
      };
    }

    return entry;
  } catch (error) {
    logger.error(`Failed to read session ${syncKey} from Supabase`, error);
    return null;
  }
}

/**
 * Safely writes a specific session to Supabase
 */
async function writeSession(syncKey: string, data: SessionEntry): Promise<void> {
  try {
    const { error } = await supabaseAdmin
      .from('ea_sessions')
      .upsert({
        syncKey,
        data,
        lastUpdated: new Date().toISOString()
      }, { onConflict: 'syncKey' });

    if (error) throw error;
  } catch (error) {
    logger.error(`Failed to write session ${syncKey} to Supabase`, error);
    throw new Error('Failed to persist session data to database');
  }
}

function sanitizeIp(ip: string | null): string | null {
  if (!ip) return null;
  const firstIp = ip.split(',')[0].trim();
  if (/^[a-fA-F0-9.:]+$/.test(firstIp)) return firstIp;
  return null;
}

function isValidSyncKey(key: string | null): key is string {
  if (!key) return false;
  return /^[a-zA-Z0-9_-]{3,64}$/.test(key);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET(request: NextRequest) {
  try {
    const syncKey =
      request.nextUrl.searchParams.get('syncKey') ||
      request.headers.get('sync-key') ||
      request.headers.get('Sync-Key');

    if (!isValidSyncKey(syncKey)) {
      return NextResponse.json(
        { success: false, error: 'Invalid or missing syncKey' },
        { status: 400, headers: corsHeaders }
      );
    }

    const entry = await readSession(syncKey);

    if (!entry) {
      return NextResponse.json(
        { success: false, error: 'No data for sync key' },
        { status: 404, headers: corsHeaders }
      );
    }

    return NextResponse.json(
      {
        success: true,
        trades: entry.trades,
        account: entry.account,
        openPositions: entry.openPositions,
        lastUpdated: entry.lastUpdated,
        lastHeartbeat: entry.lastHeartbeat,
        lastIp: entry.lastIp,
        stats: entry.stats,
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (error: any) {
    logger.error('EA webhook GET error', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const syncKey = req.headers.get('sync-key') || req.headers.get('Sync-Key');

    // 1. Rate Limiting
    const clientIp = sanitizeIp(
      req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip')
    ) || 'unknown';

    const limitResult = isRateLimited(clientIp, syncKey);
    if (limitResult.limited) {
      return NextResponse.json(
        { success: false, error: limitResult.reason || 'Rate limit exceeded' },
        { status: 429, headers: corsHeaders }
      );
    }

    if (!isValidSyncKey(syncKey)) {
      return NextResponse.json(
        { success: false, error: 'Invalid or missing sync-key header' },
        { status: 401, headers: corsHeaders }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid JSON payload' },
        { status: 400, headers: corsHeaders }
      );
    }

    const validation = PayloadSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid payload format',
          details: validation.error.issues.map((i) => ({
            path: i.path.join('.'),
            message: i.message,
          })),
        },
        { status: 400, headers: corsHeaders }
      );
    }

    const { trades, account, openPositions, isHeartbeat } = validation.data;

    // Load existing session or create new
    let session = await readSession(syncKey);

    if (!session) {
      session = {
        trades: [],
        account: null,
        openPositions: [],
        lastUpdated: 0,
        lastHeartbeat: 0,
        lastIp: null,
        stats: {
          totalSyncs: 0,
          successfulSyncs: 0,
          failedSyncs: 0,
          lastLatency: 0,
          dataVolume: 0,
        }
      };
    }

    const now = Date.now();

    // Update stats
    session.stats.totalSyncs++;
    session.stats.successfulSyncs++;
    session.stats.dataVolume += JSON.stringify(body).length;
    session.lastIp = clientIp;
    session.lastHeartbeat = now;

    if (isHeartbeat) {
      await writeSession(syncKey, session);
      eaEvents.emit('heartbeat', { syncKey, timestamp: now });
      return NextResponse.json(
        { success: true, message: 'Heartbeat received' },
        { status: 200, headers: corsHeaders }
      );
    }

    // 2. Trade Deduplication
    const existingTickets = new Set(session.trades.map(t => t.ticket));
    const newUniqueTrades = trades.filter(t => !existingTickets.has(t.ticket));

    // Merge trades
    const incomingTickets = new Set(trades.map(t => t.ticket));
    const keptOldTrades = session.trades.filter(t => !incomingTickets.has(t.ticket));
    const mergedTrades = [...keptOldTrades, ...trades];

    // Sort
    mergedTrades.sort((a, b) => {
      const timeA = new Date(a.closeTime || a.openTime).getTime();
      const timeB = new Date(b.closeTime || b.openTime).getTime();
      return timeB - timeA;
    });

    session.trades = mergedTrades;
    session.account = account ?? session.account;
    session.openPositions = openPositions;
    session.lastUpdated = now;

    await writeSession(syncKey, session);

    // 3. Real-time Updates via SSE
    eaEvents.emit('update', {
      syncKey,
      payload: {
        trades: session.trades,
        account: session.account,
        openPositions: session.openPositions,
        lastUpdated: session.lastUpdated,
        stats: session.stats
      }
    });

    return NextResponse.json(
      { success: true, message: 'Data synced successfully' },
      { status: 200, headers: corsHeaders }
    );
  } catch (error: any) {
    logger.error('EA webhook POST error', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Internal server error' },
      { status: 500, headers: corsHeaders }
    );
  }
}

