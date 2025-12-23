

'use client';

import React, { useState, useMemo, Key, ReactNode, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trade, UserProfile } from '@/lib/types';
import { calculatePnL, formatCurrency, calculateRRRatio } from '@/lib/trading-utils';
import { Search, Filter, Edit, Trash2, Loader2, ChevronDown, Star, UploadCloud, Image as ImageIcon, Briefcase, Target, Scale, Brain, ClipboardCheck, Info, Calendar, X, Camera, Eye, Mic, Play, Pause, Link as LinkIcon, List, CalendarDays } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerTrigger } from '@/components/ui/drawer';
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleComponent } from '@/components/ui/dialog';
import Image from 'next/image';
import { Separator } from '@/components/ui/separator';
import TradeHistorySkeleton from '@/components/trade-history-skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { useSupabase } from '@/lib/supabase/provider';
import { useLocalDoc, useLocalCollection } from '@/hooks/use-local-storage-data';
import { deleteTrade, getUserTradesQuery, updateTrade } from '@/lib/storage/trading-storage-service';
import { getUserProfileDocRef } from '@/lib/storage/profile-storage-service';
// Removed Firestore Timestamp import - now using Date objects
import { format } from 'date-fns';
import imageCompression from 'browser-image-compression';
import { useIsMobile } from '@/hooks/use-mobile';
import { Progress } from './ui/progress';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import TradeHistoryCalendar from '@/components/TradeHistoryCalendar';


const InfoCard = ({ title, icon, children }: { title: string, icon: React.ReactNode, children: React.ReactNode }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      {icon}
    </CardHeader>
    <CardContent>
      <div className="space-y-2 text-sm">
        {children}
      </div>
    </CardContent>
  </Card>
);

const InfoRow = ({ label, value }: { label: string, value: React.ReactNode }) => (
  <div className="flex justify-between items-center">
    <span className="text-muted-foreground">{label}</span>
    <span className="font-medium text-foreground text-right">{value}</span>
  </div>
);

function TradeDetailSheet({ trade, currency, onClose, onEdit, onDelete }: { trade: Trade, currency: string, onClose: () => void, onEdit: (trade: Trade) => void, onDelete: (trade: Trade) => void }) {
  const { toast } = useToast();
  const { user: supabaseUser } = useSupabase();
  const user = supabaseUser ? { uid: supabaseUser.id } : null;
  const [beforeImage, setBeforeImage] = useState<string | null>(null);
  const [afterImage, setAfterImage] = useState<string | null>(null);
  const [isUploadingBefore, setIsUploadingBefore] = useState(false);
  const [isUploadingAfter, setIsUploadingAfter] = useState(false);
  const beforeScreenshotRef = useRef<HTMLInputElement>(null);
  const afterScreenshotRef = useRef<HTMLInputElement>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isScreenshotDrawerOpen, setIsScreenshotDrawerOpen] = useState(false);
  const isMobile = useIsMobile();

  // Voice Memo State
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  // Screenshot swipe state
  const [screenshotSwipeState, setScreenshotSwipeState] = useState<Record<string, { x: number; startX: number }>>({});


  useEffect(() => {
    if (trade?.id) {
      setBeforeImage(trade.beforeScreenshotUrl || null);
      setAfterImage(trade.afterScreenshotUrl || null);
    }
  }, [trade]);

  const formatTime = (timeInSeconds: number) => {
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  const handlePlayPause = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      setAudioProgress((audioRef.current.currentTime / audioRef.current.duration) * 100);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setAudioDuration(audioRef.current.duration);
    }
  };

  const handleDeleteVoiceMemo = async () => {
    if (!user || !trade?.id) return;
    try {
      await updateTrade(trade.id, { voiceMemoUrl: '' });
      onClose(); // Refresh the parent component
      toast({ title: "Voice Memo Deleted" });
    } catch {
      toast({ variant: 'destructive', title: "Error", description: "Could not delete voice memo." });
    }
  };


  const handleImageUpload = async (file: File, type: 'before' | 'after') => {
    if (!trade?.id || !user?.uid) return;

    const setUploading = type === 'before' ? setIsUploadingBefore : setIsUploadingAfter;
    const setImage = type === 'before' ? setBeforeImage : setAfterImage;

    setUploading(true);
    try {
      const options = {
        maxSizeMB: 0.5, // Compress to under 500KB
        maxWidthOrHeight: 1024,
        useWebWorker: true,
      };
      const compressedFile = await imageCompression(file, options);

      const reader = new FileReader();
      reader.readAsDataURL(compressedFile);
      reader.onloadend = async () => {
        const base64data = reader.result as string;

        await updateTrade(trade.id, {
          [`${type}ScreenshotUrl`]: base64data,
        });

        setImage(base64data);
        toast({
          title: "Upload Successful",
          description: `Screenshot for '${type}' has been saved.`,
        });
        setUploading(false);
      }
      reader.onerror = () => {
        throw new Error("Could not read file for conversion.");
      }
    } catch (error) {
      console.error(`Error processing ${type} screenshot:`, error);
      toast({
        variant: "destructive",
        title: "Upload Failed",
        description: `Could not save the image. Please try again.`,
      });
      setUploading(false);
    }
  };

  // Swipe handlers for screenshots
  const handleScreenshotTouchStart = (e: React.TouchEvent<HTMLDivElement>, type: 'before' | 'after') => {
    if (!isMobile) return;
    const startX = e.touches[0].clientX;
    setScreenshotSwipeState(prev => ({ ...prev, [type]: { x: 0, startX } }));
  };

  const handleScreenshotTouchMove = (e: React.TouchEvent<HTMLDivElement>, type: 'before' | 'after') => {
    if (!isMobile || !screenshotSwipeState[type]) return;
    const currentX = e.touches[0].clientX;
    const deltaX = currentX - screenshotSwipeState[type].startX;
    const newX = Math.max(-100, Math.min(100, deltaX)); // Cap swipe distance
    setScreenshotSwipeState(prev => ({ ...prev, [type]: { ...prev[type], x: newX } }));
  };

  const handleScreenshotTouchEnd = (type: 'before' | 'after', imageSrc: string | null | undefined) => {
    if (!isMobile) return;
    const swipeData = screenshotSwipeState[type];
    if (!swipeData || !trade?.id) return;

    if (swipeData.x < -80) { // Swipe left for preview
      setPreviewImage(imageSrc || null);
    } else if (swipeData.x > 80) { // Swipe right for delete
      if (type === 'before') setBeforeImage(null);
      else setAfterImage(null);
      toast({ title: 'Screenshot Deleted' });
    }

    // Reset swipe state
    setScreenshotSwipeState(prev => {
      const newState = { ...prev };
      delete newState[type];
      return newState;
    });
  };


  if (!trade) return null;
  const pnl = calculatePnL(trade);
  const rrRatio = calculateRRRatio(trade);
  const outcome = pnl > 0 ? 'win' : pnl < 0 ? 'loss' : 'breakeven';
  const tradeDate = trade.dateTime ? new Date(trade.dateTime) : new Date();

  const getOutcomeBadgeVariant = (outcome: string): "default" | "destructive" | "secondary" | "outline" => {
    switch (outcome) {
      case 'win': return 'default';
      case 'loss': return 'destructive';
      case 'breakeven': return 'secondary';
      default: return 'outline';
    }
  };

  const screenshotContent = (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <h4 className="text-sm font-medium">Before</h4>
        {trade.beforeScreenshotUrl ? (
          <div
            className="relative group overflow-hidden rounded-md"
            onTouchStart={(e) => handleScreenshotTouchStart(e, 'before')}
            onTouchMove={(e) => handleScreenshotTouchMove(e, 'before')}
            onTouchEnd={() => handleScreenshotTouchEnd('before', trade.beforeScreenshotUrl)}
          >
            <div className="absolute inset-y-0 right-0 w-1/2 bg-destructive flex items-center justify-end pr-4 transition-transform duration-200 ease-out"
              style={{ transform: `translateX(${Math.max(0, screenshotSwipeState['before']?.x || 0)}px)` }}>
              <Trash2 className="h-5 w-5 text-white" />
            </div>
            <div className="absolute inset-y-0 left-0 w-1/2 bg-blue-600 flex items-center justify-start pl-4 transition-transform duration-200 ease-out"
              style={{ transform: `translateX(${Math.min(0, screenshotSwipeState['before']?.x || 0)}px)` }}>
              <Eye className="h-5 w-5 text-white" />
            </div>
            <div
              className="relative bg-card transition-transform duration-200 ease-out"
              style={{ transform: `translateX(${screenshotSwipeState['before']?.x || 0}px)` }}
            >
              <Image src={trade.beforeScreenshotUrl} alt="Before screenshot" width={200} height={150} className="w-full h-auto rounded-md border" />
              {!isMobile && (
                <div className="absolute top-1 right-1 flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button variant="outline" size="icon" className="h-7 w-7 bg-black/50 hover:bg-black/70 text-white" onClick={() => setPreviewImage(trade.beforeScreenshotUrl || null)}>                                        <Eye className="h-4 w-4" />
                  </Button>
                  <Button variant="destructive" size="icon" className="h-7 w-7" onClick={async () => {
                    if (!user?.uid) return;
                    try {
                      await updateTrade(trade.id, { beforeScreenshotUrl: null });
                      toast({ title: 'Screenshot Deleted' });
                    } catch (error) {
                      console.error('Error deleting before screenshot:', error);
                      toast({ variant: 'destructive', title: 'Error', description: 'Could not delete screenshot.' });
                    }
                  }}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            <input type="file" accept="image/*" ref={beforeScreenshotRef} onChange={(e) => e.target.files && handleImageUpload(e.target.files[0], 'before')} className="hidden" disabled={isUploadingBefore} />
            <Button variant="outline" className="w-full" disabled={isUploadingBefore} onClick={() => beforeScreenshotRef.current?.click()}>
              {isUploadingBefore ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Camera className="h-4 w-4 mr-2" />}
              {isUploadingBefore ? 'Uploading...' : 'Upload Image'}
            </Button>
          </>
        )}
      </div>
      <div className="space-y-2">
        <h4 className="text-sm font-medium">After</h4>
        {trade.afterScreenshotUrl ? (
          <div
            className="relative group overflow-hidden rounded-md"
            onTouchStart={(e) => handleScreenshotTouchStart(e, 'after')}
            onTouchMove={(e) => handleScreenshotTouchMove(e, 'after')}
            onTouchEnd={() => handleScreenshotTouchEnd('after', trade.afterScreenshotUrl)}
          >
            <div className="absolute inset-y-0 right-0 w-1/2 bg-destructive flex items-center justify-end pr-4 transition-transform duration-200 ease-out"
              style={{ transform: `translateX(${Math.max(0, screenshotSwipeState['after']?.x || 0)}px)` }}>
              <Trash2 className="h-5 w-5 text-white" />
            </div>
            <div className="absolute inset-y-0 left-0 w-1/2 bg-blue-600 flex items-center justify-start pl-4 transition-transform duration-200 ease-out"
              style={{ transform: `translateX(${Math.min(0, screenshotSwipeState['after']?.x || 0)}px)` }}>
              <Eye className="h-5 w-5 text-white" />
            </div>
            <div
              className="relative bg-card transition-transform duration-200 ease-out"
              style={{ transform: `translateX(${screenshotSwipeState['after']?.x || 0}px)` }}
            >
              <Image src={trade.afterScreenshotUrl} alt="After screenshot" width={200} height={150} className="w-full h-auto rounded-md border" />
              {!isMobile && (
                <div className="absolute top-1 right-1 flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button variant="outline" size="icon" className="h-7 w-7 bg-black/50 hover:bg-black/70 text-white" onClick={() => setPreviewImage(trade.afterScreenshotUrl || null)}>                                        <Eye className="h-4 w-4" />
                  </Button>
                  <Button variant="destructive" size="icon" className="h-7 w-7" onClick={async () => {
                    if (!user?.uid) return;
                    try {
                      await updateTrade(trade.id, { afterScreenshotUrl: null });
                      toast({ title: 'Screenshot Deleted' });
                    } catch (error) {
                      console.error('Error deleting after screenshot:', error);
                      toast({ variant: 'destructive', title: 'Error', description: 'Could not delete screenshot.' });
                    }
                  }}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            <input type="file" accept="image/*" ref={afterScreenshotRef} onChange={(e) => e.target.files && handleImageUpload(e.target.files[0], 'after')} className="hidden" disabled={isUploadingAfter} />
            <Button variant="outline" className="w-full" disabled={isUploadingAfter} onClick={() => afterScreenshotRef.current?.click()}>
              {isUploadingAfter ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Camera className="h-4 w-4 mr-2" />}
              {isUploadingAfter ? 'Uploading...' : 'Upload Image'}
            </Button>
          </>
        )}
      </div>
    </div>
  );


  return (
    <>
      <Dialog open={!!previewImage} onOpenChange={(open) => !open && setPreviewImage(null)}>
        <DialogContent className="max-w-4xl p-0">
          <DialogHeader className="sr-only">
            <DialogTitleComponent>Image Preview</DialogTitleComponent>
          </DialogHeader>
          {previewImage && <Image src={previewImage} alt="Fullscreen preview" width={1920} height={1080} className="w-full h-auto rounded-lg" />}
        </DialogContent>
      </Dialog>

      <Sheet open={!!trade} onOpenChange={(open) => !open && onClose()}>
        <SheetContent className="w-full max-w-full sm:max-w-lg overflow-y-auto">                    <SheetHeader>
          <SheetTitle className="text-2xl">Trade Details</SheetTitle>
          <SheetDescription>
            {format(tradeDate, "eeee, MMMM dd, yyyy 'at' hh:mm a")}
          </SheetDescription>
        </SheetHeader>
          <div className="space-y-6 py-6">
            <InfoCard title="Execution" icon={<Briefcase className="h-4 w-4 text-muted-foreground" />}>
              <InfoRow label="Pair" value={trade.currencyPair} />
              <InfoRow label="Direction" value={<Badge variant={trade.direction === 'long' ? 'default' : 'destructive'}>{(trade.direction || 'N/A').toUpperCase()}</Badge>} />
              <InfoRow label="Entry Price" value={trade.entryPrice} />
              <InfoRow label="Exit Price" value={trade.exitPrice} />
              <InfoRow label="Position Size" value={trade.positionSize} />
            </InfoCard>

            <InfoCard title="Risk Management" icon={<Target className="h-4 w-4 text-muted-foreground" />}>
              <InfoRow label="Stop Loss" value={trade.stopLoss || 'N/A'} />
              <InfoRow label="Take Profit" value={trade.takeProfit || 'N/A'} />
              <InfoRow label="R:R Ratio" value={rrRatio ? `${rrRatio}:1` : 'N/A'} />
              <InfoRow label="Strategy" value={trade.tradingStrategy || 'N/A'} />
            </InfoCard>

            <InfoCard title="Performance" icon={<Scale className="h-4 w-4 text-muted-foreground" />}>
              <InfoRow label="Outcome" value={<Badge variant={getOutcomeBadgeVariant(outcome)}>{outcome}</Badge>} />
              <InfoRow label="PnL" value={<span className={pnl >= 0 ? 'text-success' : 'text-destructive'}>{formatCurrency(pnl, currency)}</span>} />
              <InfoRow label="Rating" value={
                <div className="flex items-center">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className={`h-4 w-4 ${trade.starRating && star <= trade.starRating ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'}`} />
                  ))}
                </div>
              } />
            </InfoCard>

            <InfoCard title="Psychology" icon={<Brain className="h-4 w-4 text-muted-foreground" />}>
              <InfoRow label="Mindset" value={<span className="capitalize">{trade.mindset || 'Not specified'}</span>} />
              <InfoRow label="Plan Adherence" value={(trade.adherence || 'none').replace('exact', 'Followed Exactly').replace('minor', 'Minor Deviation').replace('major', 'Major Deviation').replace('none', 'No Plan')} />
            </InfoCard>

            {trade.voiceMemoUrl && (
              <InfoCard title="Voice Memo" icon={<Mic className="h-4 w-4 text-muted-foreground" />}>
                <div className="flex items-center gap-3 p-2 rounded-lg bg-muted/50 w-full">
                  <Button type="button" variant="ghost" size="icon" className="h-9 w-9 flex-shrink-0" onClick={handlePlayPause}>
                    {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                  </Button>
                  <div className="flex-1 space-y-1">
                    <Progress value={audioProgress} className="h-1.5" />
                    <div className="flex justify-between text-xs font-mono text-muted-foreground">
                      <span>{formatTime(currentTime)}</span>
                      <span>{formatTime(audioDuration)}</span>
                    </div>
                  </div>
                  <Button type="button" variant="ghost" size="icon" className="h-9 w-9 text-destructive" onClick={handleDeleteVoiceMemo}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <audio
                    ref={audioRef}
                    src={trade.voiceMemoUrl}
                    onTimeUpdate={handleTimeUpdate}
                    onLoadedMetadata={handleLoadedMetadata}
                    onEnded={() => setIsPlaying(false)}
                  />
                </div>
              </InfoCard>
            )}

            {trade.tags && trade.tags.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2"><Info className="h-4 w-4" /> Tags</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {trade.tags.map((tag) => (
                    <Badge key={tag} variant="secondary">{tag}</Badge>
                  ))}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><Info className="h-4 w-4" /> Detailed Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{trade.detailedNotes || 'No notes for this trade.'}</p>
              </CardContent>
            </Card>

            {isMobile ? (
              <Drawer open={isScreenshotDrawerOpen} onOpenChange={setIsScreenshotDrawerOpen}>
                <DrawerTrigger asChild>
                  <Button variant="outline" className="w-full">
                    <ImageIcon className="mr-2 h-4 w-4" /> View Screenshots
                  </Button>
                </DrawerTrigger>
                <DrawerContent>
                  <DrawerHeader>
                    <DrawerTitle>Trade Screenshots</DrawerTitle>
                    <DrawerDescription>View or upload your trade images.</DrawerDescription>
                  </DrawerHeader>
                  <div className="p-4">{screenshotContent}</div>
                </DrawerContent>
              </Drawer>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2"><ImageIcon className="h-4 w-4" /> Trade Screenshots</CardTitle>
                </CardHeader>
                <CardContent>{screenshotContent}</CardContent>
              </Card>
            )}
          </div>
          {!isMobile && (
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" onClick={() => onEdit(trade)}>Edit</Button>
              <Button variant="destructive" onClick={() => onDelete(trade)}>Delete</Button>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

export default function TradeHistoryPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user: supabaseUser } = useSupabase();
  const user = supabaseUser ? { uid: supabaseUser.id } : null;
  const isMobile = useIsMobile();
  const [searchTerm, setSearchTerm] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState<string>('all');
  const [strategyFilter, setStrategyFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [selectedTradeIds, setSelectedTradeIds] = useState<string[]>([]);
  const [activeTrade, setActiveTrade] = useState<Trade | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  const [swipeState, setSwipeState] = useState<Record<string, { x: number, startX: number }>>({});
  const [actionToConfirm, setActionToConfirm] = useState<{ action: 'delete' | 'edit', trades: Trade[] } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const tradesQuery = useMemo(() => {
    if (!user?.uid) return null;
    return getUserTradesQuery(user.uid);
  }, [user?.uid]);
  const { data: trades, isLoading: loadingTrades } = useLocalCollection(tradesQuery);

  const profileDocRef = useMemo(() => {
    if (!user?.uid) return null;
    return getUserProfileDocRef(user.uid);
  }, [user?.uid]);
  const { data: profile, isLoading: loadingProfile } = useLocalDoc<UserProfile>(profileDocRef);

  const isLoading = loadingTrades || loadingProfile;
  const currency = profile?.currency || 'USD';

  const filteredAndSortedTrades = useMemo(() => {
    if (!trades) return [];
    let processedTrades = trades.filter((trade: Trade) => {
      const pnl = calculatePnL(trade);
      const outcome = pnl > 0 ? 'win' : pnl < 0 ? 'loss' : 'breakeven';

      const matchesSearch = searchTerm === '' ||
        (trade.currencyPair && trade.currencyPair.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (trade.tradingStrategy && trade.tradingStrategy.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (trade.detailedNotes && trade.detailedNotes.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesOutcome = outcomeFilter === 'all' || outcome === outcomeFilter;
      const matchesStrategy = strategyFilter === 'all' || trade.tradingStrategy === strategyFilter;

      return matchesSearch && matchesOutcome && matchesStrategy;
    });

    // The query from firebase should already be sorted by newest first
    if (sortOrder === 'oldest') {
      processedTrades.sort((a, b) => {
        try {
          const timeA = a.dateTime ? new Date(a.dateTime).getTime() : 0;
          const timeB = b.dateTime ? new Date(b.dateTime).getTime() : 0;
          if (isNaN(timeA)) return 1; // Invalid dates go to end
          if (isNaN(timeB)) return -1;
          return timeA - timeB;
        } catch {
          return 0; // Maintain order if parsing fails
        }
      });
    }

    return processedTrades;
  }, [trades, searchTerm, outcomeFilter, strategyFilter, sortOrder]);

  useEffect(() => {
    setSelectedTradeIds([]);
  }, [searchTerm, outcomeFilter, strategyFilter, sortOrder]);

  const handleDeleteTrades = async () => {
    if (!user?.uid || !actionToConfirm) return;

    const tradesToDelete = actionToConfirm.trades.map(t => t.id);
    if (tradesToDelete.length === 0) return;

    setIsProcessing(true);
    try {
      const deletePromises = tradesToDelete.map(tradeId => {
        return deleteTrade(tradeId);
      });
      await Promise.all(deletePromises);
      toast({
        title: 'Success',
        description: `${tradesToDelete.length} trade(s) deleted successfully.`,
      });
      setSelectedTradeIds([]);
      setActiveTrade(null);
    } catch (error) {
      toast({
        variant: "destructive",
        title: 'Error',
        description: `Failed to delete trades.`,
      });
    } finally {
      setIsProcessing(false);
      setActionToConfirm(null);
    }
  };

  const handleEditTrade = () => {
    if (actionToConfirm && actionToConfirm.action === 'edit' && actionToConfirm.trades.length === 1) {
      router.push(`/log-trade?edit=${actionToConfirm.trades[0].id}`)
    }
    setActionToConfirm(null);
  }

  const handleMarkTrades = async () => {
    toast({
      title: 'Trades Marked',
      description: `${selectedTradeIds.length} trade(s) have been marked for review.`,
    });
    setSelectedTradeIds([]);
  };

  const toggleSelectAll = () => {
    if (selectedTradeIds.length === filteredAndSortedTrades.length) {
      setSelectedTradeIds([]);
    } else {
      setSelectedTradeIds(filteredAndSortedTrades.map(t => t.id as string));
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>, tradeId: string) => {
    if (!isMobile) return;
    const startX = e.touches[0].clientX;
    setSwipeState(prev => ({ ...prev, [tradeId]: { x: 0, startX } }));
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>, tradeId: string) => {
    if (!isMobile || !swipeState[tradeId]) return;
    const currentX = e.touches[0].clientX;
    const deltaX = currentX - swipeState[tradeId].startX;
    // Cap swipe distance
    const newX = Math.max(-100, Math.min(100, deltaX));
    setSwipeState(prev => ({ ...prev, [tradeId]: { ...prev[tradeId], x: newX } }));
  };

  const handleTouchEnd = (trade: Trade) => {
    if (!isMobile) return;
    const swipeData = swipeState[trade.id];
    if (!swipeData) return;

    if (swipeData.x < -80) { // Swipe left for delete
      setActionToConfirm({ action: 'delete', trades: [trade] });
    } else if (swipeData.x > 80) { // Swipe right for edit
      setActionToConfirm({ action: 'edit', trades: [trade] });
    }

    // Reset swipe state to snap back
    setSwipeState(prev => {
      const newState = { ...prev };
      delete newState[trade.id];
      return newState;
    });
  };

  const getOutcomeBadgeVariant = (outcome: string): "default" | "destructive" | "secondary" | "outline" => {
    switch (outcome) {
      case 'win':
        return 'default';
      case 'loss':
        return 'destructive';
      case 'breakeven':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const getConfirmationDescription = () => {
    if (!actionToConfirm) return '';
    const { action, trades } = actionToConfirm;
    if (action === 'delete') {
      if (trades.length === 1 && trades[0].id) {
        return `This will permanently delete the trade for ${trades[0].currencyPair}.`;
      }
      return `This will permanently delete ${selectedTradeIds.length} selected trades.`;
    }
    if (action === 'edit' && trades.length === 1) {
      return `You are about to edit the trade for ${trades[0].currencyPair}.`;
    }
    return '';
  };


  if (isLoading) {
    return (
      <TradeHistorySkeleton />
    );
  }

  return (
    <>
      <AlertDialog open={!!actionToConfirm} onOpenChange={(open) => !open && setActionToConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              {getConfirmationDescription()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing} onClick={() => setActionToConfirm(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={actionToConfirm?.action === 'delete' ? handleDeleteTrades : handleEditTrade}
              disabled={isProcessing}
              className={actionToConfirm?.action === 'delete' ? "bg-destructive hover:bg-destructive/90" : ""}
            >
              {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (actionToConfirm?.action === 'delete' ? 'Delete' : 'Edit')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {activeTrade && (
        <TradeDetailSheet
          trade={activeTrade}
          currency={currency}
          onClose={() => setActiveTrade(null)}
          onEdit={(trade) => setActionToConfirm({ action: 'edit', trades: [trade] })}
          onDelete={(trade) => setActionToConfirm({ action: 'delete', trades: [trade] })}
        />
      )}


      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Filters & Actions
              </CardTitle>
              <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
                <Button
                  variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                  className="h-8 px-3"
                >
                  <List className="h-4 w-4 mr-2" />
                  List
                </Button>
                <Button
                  variant={viewMode === 'calendar' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('calendar')}
                  className="h-8 px-3"
                >
                  <CalendarDays className="h-4 w-4 mr-2" />
                  Calendar
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center space-x-3">
                <Checkbox
                  id="select-all"
                  checked={filteredAndSortedTrades.length > 0 && selectedTradeIds.length === filteredAndSortedTrades.length}
                  onCheckedChange={toggleSelectAll}
                  aria-label="Select all trades"
                />
                <label htmlFor="select-all" className="text-sm font-medium">
                  Select All
                </label>
              </div>
              {selectedTradeIds.length > 0 && (
                <div className="flex items-center gap-2 bg-muted p-2 rounded-lg animate-fade-in">
                  <span className="text-sm font-medium">{selectedTradeIds.length} selected</span>
                  <Button variant="outline" size="sm" onClick={handleMarkTrades}>Mark for Review</Button>
                  <Button variant="destructive" size="sm" onClick={() => {
                    const tradesToDelete = trades?.filter(t => selectedTradeIds.includes(t.id)) || [];
                    setActionToConfirm({ action: 'delete', trades: tradesToDelete });
                  }}>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                </div>
              )}
            </div>
            <Separator className="my-4" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="relative md:col-span-2 lg:col-span-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search trades..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={outcomeFilter} onValueChange={setOutcomeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by outcome" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Outcomes</SelectItem>
                  <SelectItem value="win">Wins</SelectItem>
                  <SelectItem value="loss">Losses</SelectItem>
                  <SelectItem value="breakeven">Break Even</SelectItem>
                </SelectContent>
              </Select>
              <Select value={strategyFilter} onValueChange={setStrategyFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by strategy" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Strategies</SelectItem>
                  {trades && Array.from(new Set(trades.map((t: Trade) => t.tradingStrategy).filter(Boolean))).map(strategy => (
                    <SelectItem key={strategy as Key | null | undefined} value={strategy as string}>{strategy as ReactNode}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sortOrder} onValueChange={(value) => setSortOrder(value as 'newest' | 'oldest')}>
                <SelectTrigger>
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="oldest">Oldest First</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                onClick={() => {
                  setSearchTerm('');
                  setOutcomeFilter('all');
                  setStrategyFilter('all');
                  setSortOrder('newest');
                }}
              >
                Clear
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-2">
          {filteredAndSortedTrades.length === 0 ? (
            <div className="text-center py-12 bg-card rounded-lg shadow-sm">
              <p className="text-muted-foreground">No trades found matching your criteria.</p>
              <Button
                className="mt-4"
                onClick={() => router.push('/log-trade')}
              >
                Log Your First Trade
              </Button>
            </div>
          ) : viewMode === 'calendar' ? (
            <TradeHistoryCalendar
              trades={filteredAndSortedTrades}
              currency={currency}
              onTradeClick={(trade) => setActiveTrade(trade)}
            />
          ) : (
            <div className="space-y-3">
              {filteredAndSortedTrades.map((trade: Trade) => {
                const pnl = calculatePnL(trade);
                const outcome = pnl > 0 ? 'win' : pnl < 0 ? 'loss' : 'breakeven';
                const tradeDate = trade.dateTime ? new Date(trade.dateTime) : new Date();
                const currentSwipe = swipeState[trade.id] || { x: 0 };
                const direction = trade.direction || 'long';

                return (
                  <div key={trade.id} className="relative overflow-hidden rounded-xl group">
                    {/* Swipe action backgrounds */}
                    <div
                      className="absolute inset-y-0 left-0 flex items-center justify-start bg-gradient-to-r from-blue-600 to-blue-500"
                      style={{ width: `${Math.max(0, currentSwipe.x)}px`, opacity: Math.max(0, currentSwipe.x) / 100 }}
                    >
                      <Edit className="h-5 w-5 text-white mx-4" />
                    </div>
                    <div
                      className="absolute inset-y-0 right-0 flex items-center justify-end bg-gradient-to-l from-red-600 to-red-500"
                      style={{ width: `${Math.abs(Math.min(0, currentSwipe.x))}px`, opacity: Math.abs(Math.min(0, currentSwipe.x)) / 100 }}
                    >
                      <Trash2 className="h-5 w-5 text-white mx-4" />
                    </div>

                    {/* Main Card */}
                    <div
                      className={cn(
                        "relative p-4 md:p-5 cursor-pointer transition-all duration-300 ease-out",
                        "bg-gradient-to-br from-card via-card to-card/80",
                        "border border-border/50 rounded-xl",
                        "hover:shadow-lg hover:shadow-black/5 dark:hover:shadow-black/20",
                        "hover:border-border hover:scale-[1.01]",
                        "backdrop-blur-sm",
                        outcome === 'win' && 'border-l-4 border-l-emerald-500 dark:border-l-emerald-400',
                        outcome === 'loss' && 'border-l-4 border-l-red-500 dark:border-l-red-400',
                        outcome === 'breakeven' && 'border-l-4 border-l-slate-400 dark:border-l-slate-500'
                      )}
                      style={{ transform: `translateX(${currentSwipe.x}px)` }}
                      onTouchStart={(e) => handleTouchStart(e, trade.id)}
                      onTouchMove={(e) => handleTouchMove(e, trade.id)}
                      onTouchEnd={() => handleTouchEnd(trade)}
                      onClick={() => setActiveTrade(trade)}
                    >
                      {/* Top Row - Main Info */}
                      <div className="flex items-center justify-between gap-4">
                        {/* Left Side - Checkbox + Pair Info */}
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <Checkbox
                            checked={selectedTradeIds.includes(trade.id as string)}
                            onCheckedChange={(checked) => {
                              setSelectedTradeIds(prev =>
                                checked ? [...prev, trade.id as string] : prev.filter(id => id !== trade.id)
                              )
                            }}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`Select trade ${trade.id}`}
                            className="flex-shrink-0"
                          />

                          {/* Pair and Date */}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-foreground text-base md:text-lg tracking-tight truncate">
                                {trade.currencyPair}
                              </span>
                              <Badge
                                variant={direction === 'long' ? 'default' : 'destructive'}
                                className={cn(
                                  "text-[10px] px-1.5 py-0 h-5 font-semibold uppercase tracking-wider",
                                  direction === 'long'
                                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                                    : "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30"
                                )}
                              >
                                {direction === 'long' ? '↑ LONG' : '↓ SHORT'}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                              <Calendar className="h-3 w-3" />
                              <span>{format(tradeDate, 'MMM d, yyyy • h:mm a')}</span>
                            </div>
                          </div>
                        </div>

                        {/* Right Side - PnL */}
                        <div className="flex flex-col items-end flex-shrink-0">
                          <div className={cn(
                            "font-bold text-lg md:text-xl tabular-nums tracking-tight",
                            pnl > 0 && "text-emerald-600 dark:text-emerald-400",
                            pnl < 0 && "text-red-600 dark:text-red-400",
                            pnl === 0 && "text-muted-foreground"
                          )}>
                            {pnl >= 0 ? '+' : ''}{formatCurrency(pnl, currency)}
                          </div>
                          <Badge
                            variant={getOutcomeBadgeVariant(outcome)}
                            className={cn(
                              "mt-1 text-[10px] font-semibold uppercase tracking-wider",
                              outcome === 'win' && "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
                              outcome === 'loss' && "bg-red-500/15 text-red-600 dark:text-red-400",
                              outcome === 'breakeven' && "bg-slate-500/15 text-slate-600 dark:text-slate-400"
                            )}
                          >
                            {outcome}
                          </Badge>
                        </div>
                      </div>

                      {/* Bottom Row - Additional Details (Desktop) */}
                      <div className="hidden md:flex items-center justify-between mt-3 pt-3 border-t border-border/50">
                        {/* Tags */}
                        <div className="flex items-center gap-2 flex-1">
                          {trade.tags && trade.tags.length > 0 ? (
                            <>
                              {trade.tags.slice(0, 3).map(tag => (
                                <Badge
                                  key={tag}
                                  variant="secondary"
                                  className="text-[10px] bg-muted/50 hover:bg-muted transition-colors"
                                >
                                  {tag}
                                </Badge>
                              ))}
                              {trade.tags.length > 3 && (
                                <Badge variant="outline" className="text-[10px]">
                                  +{trade.tags.length - 3}
                                </Badge>
                              )}
                            </>
                          ) : (
                            <span className="text-xs text-muted-foreground/60 italic">No tags</span>
                          )}
                        </div>

                        {/* Entry/Exit Prices */}
                        <div className="hidden lg:flex items-center gap-6 text-sm">
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground text-xs">Entry</span>
                            <span className="font-mono font-medium text-foreground">{trade.entryPrice?.toFixed(5) || '—'}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground text-xs">Exit</span>
                            <span className="font-mono font-medium text-foreground">{trade.exitPrice?.toFixed(5) || '—'}</span>
                          </div>
                        </div>

                        {/* Strategy */}
                        {trade.tradingStrategy && (
                          <div className="flex items-center gap-2 ml-4">
                            <Target className="h-3 w-3 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">{trade.tradingStrategy}</span>
                          </div>
                        )}
                      </div>

                      {/* Mobile Bottom Row */}
                      <div className="flex md:hidden items-center justify-between mt-2 pt-2 border-t border-border/30">
                        {trade.tags && trade.tags.length > 0 ? (
                          <div className="flex items-center gap-1">
                            {trade.tags.slice(0, 2).map(tag => (
                              <Badge key={tag} variant="secondary" className="text-[9px] px-1.5 py-0 h-4">
                                {tag}
                              </Badge>
                            ))}
                            {trade.tags.length > 2 && (
                              <span className="text-[10px] text-muted-foreground">+{trade.tags.length - 2}</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[10px] text-muted-foreground/60 italic">No tags</span>
                        )}
                        {trade.tradingStrategy && (
                          <span className="text-[10px] text-muted-foreground truncate max-w-[100px]">
                            {trade.tradingStrategy}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
