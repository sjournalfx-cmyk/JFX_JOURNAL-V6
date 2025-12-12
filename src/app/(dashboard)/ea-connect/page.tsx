'use client';

import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { cn } from '@/lib/utils';
import { Switch } from '@/components/ui/switch';
import { useFirebase } from '@/firebase';
import { createTrade } from '@/lib/storage/trading-storage-service';
import { updateUserProfile } from '@/lib/storage/profile-storage-service';
import { useToast } from '@/hooks/use-toast';
import type { Trade as AppTrade } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OpenPositionsDisplay } from '@/components/ea/OpenPositionsDisplay';
import { ConnectionTimeline, TimelineEvent } from '@/components/ea/ConnectionTimeline';
import { TradeImportProgress } from '@/components/ea/TradeImportProgress';
import { EAConfigQRCode } from '@/components/ea/EAConfigQRCode';
import { EAAnalyticsDashboard } from '@/components/ea/EAAnalyticsDashboard';
import { encryptValue, decryptValue } from '@/lib/ea/sync-key-crypto';

// Types
type EATrade = {
  ticket: number;
  symbol: string;
  type: string;
  openTime: string;
  closeTime?: string;
  profit: number;
  commission?: number;
  swap?: number;
  lots: number;
  openPrice?: number;
  closePrice?: number;
  comment?: string;
};

type AccountInfo = {
  login: number;
  name: string;
  server: string;
  currency: string;
  leverage: number;
  balance: number;
  equity: number;
  isReal: boolean;
};

type OpenPosition = {
  ticket: number;
  symbol: string;
  type: string;
  openTime: string;
  openPrice: number;
  currentPrice: number;
  sl: number;
  tp: number;
  lots: number;
  swap: number;
  profit: number;
  comment?: string;
};

type SessionStats = {
  totalSyncs: number;
  successfulSyncs: number;
  failedSyncs: number;
  lastLatency: number;
  dataVolume: number;
};

type SessionData = {
  trades: EATrade[];
  account: AccountInfo | null | undefined;
  openPositions: OpenPosition[];
  lastUpdated: number;
  lastHeartbeat: number;
  lastIp: string | null;
  stats: SessionStats;
};

type ConnectionStatus = 'idle' | 'listening' | 'connecting' | 'live' | 'error';

const SYNC_KEY_STORAGE = 'ea_sync_key';
const SESSION_STORAGE_PREFIX = 'ea_session_';
const IMPORTED_TICKETS_STORAGE = 'ea_imported_tickets';
const SYNC_TO_HISTORY_STORAGE = 'ea_sync_to_history';
const DEFAULT_SYNC_KEY = 'default_user';

export default function EAConnectPage() {
  const { user, firestore } = useFirebase();
  const { toast } = useToast();

  const [syncKey, setSyncKey] = useState<string>(DEFAULT_SYNC_KEY);
  const [backendUrl, setBackendUrl] = useState<string>('http://127.0.0.1:3000/api/ea-webhook');
  const [session, setSession] = useState<SessionData | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [message, setMessage] = useState<string>('');
  const [syncToHistory, setSyncToHistory] = useState<boolean>(false);
  const [importedTickets, setImportedTickets] = useState<Set<number>>(new Set());
  const [isImporting, setIsImporting] = useState(false);
  const [isUpdatingBalance, setIsUpdatingBalance] = useState(false);
  const [copied, setCopied] = useState<'key' | 'url' | null>(null);
  const [showWizard, setShowWizard] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [latencyHistory, setLatencyHistory] = useState<{ time: string; latency: number }[]>([]);
  const [importProgress, setImportProgress] = useState({ total: 0, current: 0, currentTicket: 0 });

  // Ref for SSE connection
  const eventSourceRef = useRef<EventSource | null>(null);

  // Status configuration based on connection status
  const statusConfig = useMemo(() => {
    switch (status) {
      case 'live':
        return { text: 'Connected', dot: 'bg-emerald-500', bg: 'bg-emerald-500/10', textColor: 'text-emerald-500' };
      case 'listening':
        return { text: 'Listening...', dot: 'bg-amber-500', bg: 'bg-amber-500/10', textColor: 'text-amber-500' };
      case 'connecting':
        return { text: 'Connecting...', dot: 'bg-blue-500', bg: 'bg-blue-500/10', textColor: 'text-blue-500' };
      case 'error':
        return { text: 'Error', dot: 'bg-red-500', bg: 'bg-red-500/10', textColor: 'text-red-500' };
      default:
        return { text: 'Disconnected', dot: 'bg-gray-500', bg: 'bg-gray-500/10', textColor: 'text-gray-500' };
    }
  }, [status]);

  // Generate a new random sync key
  const generateSyncKey = useCallback(() => {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 12; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setSyncKey(result);
    toast({ title: 'New Sync Key Generated', description: 'Make sure to update your EA with the new key.' });
  }, [toast]);

  // Initialize state from local storage
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const init = async () => {
      const savedKeyEncrypted = localStorage.getItem(SYNC_KEY_STORAGE);
      if (savedKeyEncrypted) {
        const decrypted = await decryptValue(savedKeyEncrypted);
        // Validate that the decrypted key is actually a valid sync key
        if (/^[a-zA-Z0-9_-]{3,64}$/.test(decrypted)) {
          setSyncKey(decrypted);
        } else {
          console.warn('Stored sync key was invalid, resetting to default');
          setSyncKey(DEFAULT_SYNC_KEY);
        }
      }

      const savedSyncToggle = localStorage.getItem(SYNC_TO_HISTORY_STORAGE);
      if (savedSyncToggle === 'true') setSyncToHistory(true);

      const savedTickets = localStorage.getItem(IMPORTED_TICKETS_STORAGE);
      if (savedTickets) {
        try {
          setImportedTickets(new Set(JSON.parse(savedTickets)));
        } catch { }
      }

      // Fix for MT5 localhost issue
      let origin = window.location.origin;
      if (origin.includes('localhost')) origin = origin.replace('localhost', '127.0.0.1');
      setBackendUrl(`${origin}/api/ea-webhook`);

      const cachedKey = savedKeyEncrypted ? await decryptValue(savedKeyEncrypted) : DEFAULT_SYNC_KEY;
      // Also validate cached key before using it for session lookup
      const validCachedKey = /^[a-zA-Z0-9_-]{3,64}$/.test(cachedKey) ? cachedKey : DEFAULT_SYNC_KEY;

      const cached = localStorage.getItem(`${SESSION_STORAGE_PREFIX}${validCachedKey}`);
      if (cached) {
        try {
          setSession(JSON.parse(cached));
          setStatus('live');
          setMessage('Loaded last session from cache.');
        } catch { }
      }
    };

    init();
  }, []);

  // Persist state changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saveKey = async () => {
      const encrypted = await encryptValue(syncKey);
      localStorage.setItem(SYNC_KEY_STORAGE, encrypted);
    };
    saveKey();
  }, [syncKey]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(SYNC_TO_HISTORY_STORAGE, syncToHistory.toString());
  }, [syncToHistory]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(IMPORTED_TICKETS_STORAGE, JSON.stringify(Array.from(importedTickets)));
  }, [importedTickets]);

  const addTimelineEvent = useCallback((type: TimelineEvent['type'], message: string, details?: string) => {
    const newEvent: TimelineEvent = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      timestamp: Date.now(),
      message,
      details
    };
    setTimelineEvents(prev => [newEvent, ...prev].slice(0, 50));
  }, []);

  const convertEATradeToAppTrade = useCallback((eaTrade: EATrade): Omit<AppTrade, 'id'> => {
    const closeTime = eaTrade.closeTime || eaTrade.openTime;
    const closeDate = new Date(closeTime);
    const openDate = new Date(eaTrade.openTime);
    let outcome: 'win' | 'loss' | 'breakeven' = 'breakeven';
    if (eaTrade.profit > 0.01) outcome = 'win';
    else if (eaTrade.profit < -0.01) outcome = 'loss';
    const direction: 'Long' | 'Short' = eaTrade.type === 'Buy' ? 'Long' : 'Short';
    return {
      currencyPair: eaTrade.symbol,
      direction,
      entryPrice: eaTrade.openPrice || 0,
      exitPrice: eaTrade.closePrice || eaTrade.openPrice || 0,
      pnl: eaTrade.profit + (eaTrade.commission || 0) + (eaTrade.swap || 0),
      positionSize: eaTrade.lots,
      outcome,
      dateTime: closeDate,
      date: closeDate.toISOString().split('T')[0],
      time: closeDate.toTimeString().split(' ')[0].substring(0, 5),
      entryTimestamp: openDate,
      exitTimestamp: closeDate,
      detailedNotes: `EA Trade #${eaTrade.ticket}${eaTrade.comment ? ` - ${eaTrade.comment}` : ''}`,
      tags: ['EA-Import', `Ticket-${eaTrade.ticket}`],
      userId: user?.uid || '',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }, [user?.uid]);

  const importEATrades = useCallback(async (trades: EATrade[]) => {
    if (!user?.uid || !firestore || isImporting) return;
    setIsImporting(true);
    setImportProgress({ total: trades.length, current: 0, currentTicket: 0 });

    let importedCount = 0, skippedCount = 0;
    try {
      for (const eaTrade of trades) {
        if (importedTickets.has(eaTrade.ticket)) { skippedCount++; continue; }

        setImportProgress(prev => ({ ...prev, current: importedCount + skippedCount + 1, currentTicket: eaTrade.ticket }));

        try {
          await createTrade(firestore, user.uid, convertEATradeToAppTrade(eaTrade));
          setImportedTickets((prev) => new Set([...prev, eaTrade.ticket]));
          importedCount++;
        } catch (error: any) {
          console.error(`Failed to import trade ${eaTrade.ticket}:`, error);
          addTimelineEvent('error', `Import Failed #${eaTrade.ticket}`, error.message);
        }
      }
      if (importedCount > 0) {
        toast({ title: 'Trades Imported', description: `Successfully imported ${importedCount} trade(s)${skippedCount > 0 ? ` (${skippedCount} already imported)` : ''}` });
        addTimelineEvent('info', `Imported ${importedCount} trades`, `${skippedCount} skipped`);
      }
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Import Error', description: error?.message || 'Failed to import trades' });
    } finally {
      setIsImporting(false);
      setImportProgress(prev => ({ ...prev, current: prev.total })); // Complete
    }
  }, [user?.uid, firestore, isImporting, importedTickets, convertEATradeToAppTrade, toast, addTimelineEvent]);

  const handleUseEABalance = async () => {
    if (!user?.uid || !session?.account || isUpdatingBalance) return;
    setIsUpdatingBalance(true);
    try {
      await updateUserProfile(firestore, user.uid, { accountBalance: session.account.balance, currency: session.account.currency });
      toast({ title: 'Account Updated', description: `Balance set to ${session.account.currency} ${session.account.balance.toFixed(2)}` });
      addTimelineEvent('info', 'Balance Updated', `Set to ${session.account.balance}`);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Update Error', description: error?.message || 'Failed to update account balance' });
    } finally { setIsUpdatingBalance(false); }
  };

  // Auto-import effect - Optimized to prevent loops
  useEffect(() => {
    if (!syncToHistory || !session?.trades?.length || !user?.uid || isImporting) return;

    // Only trigger if we have NEW trades that haven't been imported
    const newTrades = session.trades.filter((trade) => !importedTickets.has(trade.ticket));

    if (newTrades.length > 0) {
      importEATrades(newTrades);
    }
  }, [session?.trades, syncToHistory, user?.uid, isImporting, importedTickets, importEATrades]);

  const downloadUrl = useMemo(() => `/api/ea-download?syncKey=${encodeURIComponent(syncKey)}&backendUrl=${encodeURIComponent(backendUrl)}`, [syncKey, backendUrl]);

  // SSE Connection Logic
  const connectSSE = useCallback(() => {
    setStatus('connecting');
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    const url = `/api/ea-sse?syncKey=${encodeURIComponent(syncKey)}`;
    const es = new EventSource(url);
    eventSourceRef.current = es;

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'connected') {
          setStatus('listening');
          setMessage('Connected to real-time stream. Waiting for EA...');
          addTimelineEvent('info', 'Stream Connected', 'Waiting for EA data');
        } else if (data.type === 'heartbeat') {
          // Update last heartbeat time
          setSession(prev => prev ? { ...prev, lastHeartbeat: data.timestamp } : null);
          addTimelineEvent('heartbeat', 'Heartbeat Received');
        } else if (data.type === 'update') {
          const sessionData = data.data as SessionData;
          setSession(sessionData);
          setStatus('live');
          setMessage('Live data received from EA.');
          addTimelineEvent('sync', 'Data Synced', `${sessionData.trades.length} trades, ${sessionData.openPositions.length} positions`);

          // Update latency history
          if (sessionData.stats?.lastLatency) {
            setLatencyHistory(prev => [
              ...prev,
              { time: new Date().toLocaleTimeString(), latency: sessionData.stats.lastLatency }
            ].slice(-20));
          }

          if (typeof window !== 'undefined') localStorage.setItem(`${SESSION_STORAGE_PREFIX}${syncKey}`, JSON.stringify(sessionData));
        }
      } catch (e) {
        console.error('SSE Parse Error', e);
      }
    };

    es.onerror = () => {
      setStatus('error');
      setMessage('Connection lost. Reconnecting...');
      addTimelineEvent('error', 'Connection Lost', 'Attempting reconnect...');
      es.close();
      // Retry after 5s
      setTimeout(connectSSE, 5000);
    };

  }, [syncKey, addTimelineEvent]);

  // Cleanup SSE on unmount
  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  const toggleConnection = () => {
    if (status === 'idle' || status === 'error') {
      connectSSE();
    } else {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      setStatus('idle');
      setMessage('Disconnected');
      setSession(null);
      addTimelineEvent('info', 'Disconnected', 'User initiated disconnect');
    }
  };

  const lastUpdatedLabel = useMemo(() => {
    if (!session?.lastUpdated) return 'Not yet synced';
    return new Date(session.lastUpdated).toLocaleString();
  }, [session?.lastUpdated]);

  const handleCopy = async (type: 'key' | 'url', value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  };

  const steps = useMemo(() => [
    {
      title: "Configure MT5 WebRequest",
      content: (
        <div className="space-y-3">
          <p className="text-sm text-foreground/70">Allow the webhook URL in MT5 settings:</p>
          <ol className="space-y-2 text-sm">
            {['Open MetaTrader 5', 'Go to Tools → Options (Ctrl+O)', 'Click Expert Advisors tab', 'Enable "Allow WebRequest for listed URL"', 'Click "+" and add the URL below'].map((step, i) => (
              <li key={i} className="flex gap-2.5 items-center">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">{i + 1}</span>
                <span className="text-foreground/80">{step}</span>
              </li>
            ))}
          </ol>
          <div className="p-3 rounded-lg bg-background/50 border border-border cursor-pointer hover:bg-background/80 transition-colors group" onClick={() => handleCopy('url', backendUrl)}>
            <div className="flex items-center justify-between mb-1">
              <p className="text-[10px] text-foreground/50 uppercase tracking-wider">Webhook URL (click to copy)</p>
              {copied === 'url' && <span className="text-[10px] text-emerald-400 font-bold">COPIED</span>}
            </div>
            <code className="text-sm text-emerald-400 font-mono break-all group-hover:underline">{backendUrl}</code>
          </div>
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
            <svg className="w-4 h-4 flex-shrink-0 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="text-xs text-amber-300">MT5 doesn't accept "localhost" - we use <code className="bg-black/20 px-1 rounded font-mono">127.0.0.1</code></p>
          </div>
        </div>
      )
    },
    {
      title: "Install Bridge EA",
      content: (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-foreground/70">Download and install the EA file:</p>
            <button onClick={() => window.open(downloadUrl, '_blank')} className="flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground transition-all shadow-sm">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Download EA
            </button>
          </div>

          <ol className="space-y-2 text-sm">
            {['In MT5, go to File → Open Data Folder', 'Navigate to MQL5 → Experts folder', 'Copy the downloaded .mq5 file into this folder', 'In MT5 Navigator, right-click Expert Advisors → Refresh'].map((step, i) => (
              <li key={i} className="flex gap-2.5 items-center">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">{i + 1}</span>
                <span className="text-foreground/80">{step}</span>
              </li>
            ))}
          </ol>
          <div className="p-2.5 rounded-lg bg-background/50 border border-border">
            <p className="text-[10px] text-foreground/50 mb-0.5 uppercase tracking-wider">Install location</p>
            <code className="text-xs text-emerald-400 font-mono break-all">...\MQL5\Experts\JFX_JOURNAL_BRIDGE.mq5</code>
          </div>
        </div>
      )
    },
    {
      title: "Attach EA to Chart",
      content: (
        <div className="space-y-3">
          <p className="text-sm text-foreground/70">Attach the EA to any MT5 chart:</p>
          <ol className="space-y-2 text-sm">
            {['Open any chart in MT5 (symbol doesn\'t matter)', 'In Navigator, find JFX_JOURNAL_BRIDGE', 'Double-click or drag it onto the chart', 'Check ☑ "Allow DLL imports" (Common tab)', 'Click OK to attach the EA'].map((step, i) => (
              <li key={i} className="flex gap-2.5 items-center">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">{i + 1}</span>
                <span className="text-foreground/80">{step}</span>
              </li>
            ))}
          </ol>
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <svg className="w-4 h-4 flex-shrink-0 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
            <p className="text-xs text-emerald-300">Success: You'll see a smiley face 😊 in the chart's top-right corner</p>
          </div>
        </div>
      )
    },
    {
      title: "Mobile Setup (Optional)",
      content: (
        <div className="space-y-4 flex flex-col items-center">
          <EAConfigQRCode syncKey={syncKey} backendUrl={backendUrl} />
        </div>
      )
    },
    {
      title: "Start Listening",
      content: (
        <div className="space-y-3">
          <p className="text-sm text-foreground/70">Enable listening in this app:</p>

          {status === 'live' && session?.account ? (
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                    </span>
                    <h3 className="font-bold text-emerald-500 text-sm">Live Connected</h3>
                  </div>
                  <span className="text-[10px] text-emerald-600/70 font-mono">Ping: {new Date().getTime() - session.lastUpdated < 5000 ? '< 5s' : '> 5s'}</span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="space-y-0.5">
                    <p className="text-[10px] text-foreground/50 uppercase tracking-wider">Account</p>
                    <p className="font-mono font-medium text-foreground text-sm">{session.account.login}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[10px] text-foreground/50 uppercase tracking-wider">Broker</p>
                    <p className="font-medium text-foreground truncate text-sm" title={session.account.server}>{session.account.server}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[10px] text-foreground/50 uppercase tracking-wider">Type</p>
                    <span className={cn("inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium", session.account.isReal ? "bg-emerald-500/20 text-emerald-600" : "bg-amber-500/20 text-amber-600")}>
                      {session.account.isReal ? 'Real' : 'Demo'}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[10px] text-foreground/50 uppercase tracking-wider">Leverage</p>
                    <p className="font-mono text-foreground text-sm">1:{session.account.leverage}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-emerald-500/20">
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-[10px] text-foreground/50 uppercase tracking-wider mb-0.5">Balance</p>
                      <p className="text-xl font-bold text-foreground">{session.account.currency} {session.account.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-foreground/50 uppercase tracking-wider mb-0.5">Equity</p>
                      <p className="text-base font-medium text-foreground/80">{session.account.currency} {session.account.equity.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={toggleConnection}
                className="w-full py-2 text-xs text-red-400 hover:text-red-500 hover:bg-red-500/5 rounded-lg transition-colors border border-transparent hover:border-red-500/20"
              >
                Disconnect & Reset
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-background/50 border border-border space-y-3">
                <div>
                  <label className="text-xs font-medium text-foreground">Sync Key</label>
                  <div className="flex gap-2 mt-1.5">
                    <input value={syncKey} onChange={(e) => setSyncKey(e.target.value)} className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-xs font-mono text-primary focus:outline-none focus:ring-2 focus:ring-primary/50" />
                    <button onClick={() => handleCopy('key', syncKey)} className="px-3 py-2 rounded-lg bg-muted hover:bg-muted/80 border border-border text-xs min-w-[50px]">{copied === 'key' ? '✓' : 'Copy'}</button>
                    <button onClick={generateSyncKey} className="px-3 py-2 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 text-xs">New</button>
                  </div>
                </div>
                {status === 'listening' && (
                  <div className="pt-2 border-t border-border">
                    <div className="flex items-center gap-2 text-amber-500 animate-pulse">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                      <p className="text-xs font-medium">Waiting for EA connection...</p>
                    </div>
                    <p className="text-[10px] text-foreground/50 mt-0.5 pl-3.5">Make sure the EA is attached to a chart in MT5.</p>
                  </div>
                )}
              </div>

              <button
                onClick={toggleConnection}
                disabled={status === 'listening' || status === 'connecting'}
                className={cn(
                  "w-full flex items-center justify-center gap-2 text-sm font-medium px-4 py-2.5 rounded-xl transition-all",
                  (status === 'listening' || status === 'connecting')
                    ? "bg-amber-500/10 text-amber-500 border border-amber-500/20 cursor-wait"
                    : "bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
                )}
              >
                {(status === 'listening' || status === 'connecting') ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-amber-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Listening...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.636 18.364a9 9 0 010-12.728m12.728 0a9 9 0 010 12.728m-9.9-2.829a5 5 0 010-7.07m7.072 0a5 5 0 010 7.07M13 12a1 1 0 11-2 0 1 1 0 012 0z" /></svg>
                    Start Listening
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )
    }
  ], [backendUrl, copied, downloadUrl, generateSyncKey, status, syncKey, session, toggleConnection]);

  return (
    <div className="min-h-screen p-4 md:p-6 lg:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.348 14.651a3.75 3.75 0 010-5.303m5.304 0a3.75 3.75 0 010 5.303m-7.425 2.122a6.75 6.75 0 010-9.546m9.546 0a6.75 6.75 0 010 9.546M5.106 18.894c-3.808-3.808-3.808-9.98 0-13.789m13.788 0c3.808 3.808 3.808 9.981 0 13.79M12 12h.008v.007H12V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" /></svg>
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">EA Connect</h1>
            <p className="text-sm text-foreground/60">Bridge your MT5 Expert Advisor</p>
          </div>
        </div>
        <div className={cn("px-4 py-2 rounded-full border backdrop-blur-sm", statusConfig.bg, "border-" + statusConfig.dot.replace('bg-', ''))}>
          <span className="flex items-center gap-2">
            <span className={cn("w-2 h-2 rounded-full", statusConfig.dot)} />
            <span className={cn("text-sm font-medium", statusConfig.textColor)}>{statusConfig.text}</span>
          </span>
        </div>
      </div>

      {!showWizard ? (
        <div className="max-w-6xl mx-auto space-y-6">
          {!session?.account ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-6">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 text-primary">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-2">Connect Your MT5 EA</h2>
                <p className="text-foreground/60">Follow our step-by-step wizard to sync your MetaTrader 5 trades automatically</p>
              </div>
              <button onClick={() => setShowWizard(true)} className="inline-flex items-center gap-2 px-8 py-4 text-lg font-semibold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground transition-all shadow-lg shadow-primary/20">
                Start Connection Wizard
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Status & Controls */}
              <div className="space-y-6">
                <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
                  <h3 className="font-semibold text-foreground">Connection Status</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Status</span>
                      <span className="font-medium text-emerald-500">Connected</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Last Update</span>
                      <span>{lastUpdatedLabel}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Latency</span>
                      <span>{session?.stats?.lastLatency || 0} ms</span>
                    </div>
                  </div>
                  <div className="pt-4 border-t">
                    <button onClick={toggleConnection} className="w-full py-2 text-sm text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">
                      Disconnect
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
                  <h3 className="font-semibold text-foreground">Account Info</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Login</span>
                      <span className="font-mono">{session?.account?.login || '-'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Balance</span>
                      <span className="font-bold">{session?.account ? `${session.account.currency} ${session.account.balance.toFixed(2)}` : '-'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Equity</span>
                      <span>{session?.account ? `${session.account.currency} ${session.account.equity.toFixed(2)}` : '-'}</span>
                    </div>
                  </div>
                  <button onClick={handleUseEABalance} disabled={isUpdatingBalance || !session?.account} className="w-full mt-2 py-2 text-xs bg-primary/10 text-primary hover:bg-primary/20 rounded-lg transition-colors disabled:opacity-50">
                    {isUpdatingBalance ? 'Updating...' : 'Sync Balance to Profile'}
                  </button>
                </div>

                <div className="rounded-2xl border border-border bg-card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-foreground">Settings</h3>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-foreground">Auto-import History</p>
                      <p className="text-xs text-foreground/50">{syncToHistory ? 'Enabled' : 'Disabled'}</p>
                    </div>
                    <Switch checked={syncToHistory} onCheckedChange={setSyncToHistory} />
                  </div>
                </div>
              </div>

              {/* Right Column: Main Content */}
              <div className="lg:col-span-2 space-y-6">
                <Tabs defaultValue="positions" className="w-full">
                  <TabsList className="w-full justify-start bg-muted/50 p-1 rounded-xl">
                    <TabsTrigger value="positions" className="rounded-lg">Open Positions ({session?.openPositions?.length || 0})</TabsTrigger>
                    <TabsTrigger value="history" className="rounded-lg">History ({session?.trades?.length || 0})</TabsTrigger>
                    <TabsTrigger value="analytics" className="rounded-lg">Analytics</TabsTrigger>
                    <TabsTrigger value="timeline" className="rounded-lg">Timeline</TabsTrigger>
                  </TabsList>

                  <TabsContent value="positions" className="mt-4">
                    <OpenPositionsDisplay positions={session?.openPositions || []} />
                  </TabsContent>

                  <TabsContent value="history" className="mt-4">
                    {isImporting && (
                      <div className="mb-4">
                        <TradeImportProgress
                          total={importProgress.total}
                          current={importProgress.current}
                          isComplete={false}
                          currentTicket={importProgress.currentTicket}
                        />
                      </div>
                    )}
                    <div className="rounded-xl border border-border bg-card overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-muted/50">
                            <tr>{['Ticket', 'Symbol', 'Type', 'Lots', 'P&L'].map(h => <th key={h} className="px-4 py-3 text-left text-xs font-medium text-foreground/60 uppercase">{h}</th>)}</tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {(session?.trades || []).slice(0, 10).map((t) => (
                              <tr key={t.ticket} className="hover:bg-muted/30">
                                <td className="px-4 py-3 text-sm font-mono text-foreground/80">#{t.ticket}</td>
                                <td className="px-4 py-3 text-sm font-medium text-foreground">{t.symbol}</td>
                                <td className="px-4 py-3"><span className={cn("text-xs px-2 py-1 rounded-full", t.type === 'Buy' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400')}>{t.type}</span></td>
                                <td className="px-4 py-3 text-sm text-foreground/80">{t.lots}</td>
                                <td className={cn("px-4 py-3 text-sm font-bold", t.profit >= 0 ? 'text-emerald-400' : 'text-red-400')}>{t.profit >= 0 ? '+' : ''}{t.profit.toFixed(2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="analytics" className="mt-4">
                    {session?.stats && <EAAnalyticsDashboard stats={session.stats} latencyHistory={latencyHistory} />}
                  </TabsContent>

                  <TabsContent value="timeline" className="mt-4">
                    <div className="rounded-xl border border-border bg-card p-4">
                      <ConnectionTimeline events={timelineEvents} />
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="max-w-3xl mx-auto">
          <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
            <div className="p-4 border-b border-border bg-muted/10">
              <div className="flex items-center gap-2 mb-3">
                {steps.map((_, idx) => (
                  <div key={idx} className="flex items-center flex-1">
                    <div className={cn("w-full h-1.5 rounded-full transition-all", idx < currentStep ? "bg-primary" : idx === currentStep ? "bg-primary/50" : "bg-muted")} />
                    {idx < steps.length - 1 && <div className="w-1" />}
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-foreground/50 font-medium uppercase tracking-wider">Step {currentStep + 1} of {steps.length}</p>
                  <h2 className="text-xl font-bold text-foreground">{steps[currentStep].title}</h2>
                </div>
                <button onClick={() => setShowWizard(false)} className="p-1 rounded-md hover:bg-muted text-foreground/50 hover:text-foreground transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            </div>

            <div className="p-5 min-h-[300px] flex flex-col justify-center">{steps[currentStep].content}</div>

            <div className="p-4 border-t border-border bg-muted/10 flex justify-between">
              <button onClick={() => setCurrentStep(Math.max(0, currentStep - 1))} disabled={currentStep === 0} className="px-4 py-2 text-sm rounded-lg border border-border text-foreground hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-all">Previous</button>
              {currentStep < steps.length - 1 ? (
                <button onClick={() => setCurrentStep(currentStep + 1)} className="px-5 py-2 text-sm rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-medium transition-all shadow-sm">Next Step</button>
              ) : (
                <button onClick={() => setShowWizard(false)} className="px-5 py-2 text-sm rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-medium transition-all shadow-sm">Finish</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
