
'use client';

import React, { Suspense, useState, useEffect, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { TradeForm } from '@/components/trade-form';
import { useToast } from '@/hooks/use-toast';
import { type Trade, UserProfile } from '@/lib/types';
import { ReloadIcon, UploadIcon } from '@radix-ui/react-icons';
import AIImporter from '@/components/AIImporter';
import { TradeSummary } from '@/components/trade-summary';
import { Button } from '@/components/ui/button';
import { useSupabase } from '@/lib/supabase/provider';
import { useLocalDoc } from '@/hooks/use-local-storage-data';
import { createTrade, updateTrade, getTradeById } from '@/lib/storage/trading-storage-service';
import { getUserProfileDocRef } from '@/lib/storage/profile-storage-service';
import Link from 'next/link';
import { UploadCloud } from 'lucide-react';
import { cn } from '@/lib/utils';

function LogTradeFormPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { user: supabaseUser } = useSupabase();
  const user = supabaseUser ? { uid: supabaseUser.id } : null;

  const [isImporterOpen, setIsImporterOpen] = useState(false);
  const [formValues, setFormValues] = useState<Partial<Trade>>({});
  const [isLoading, setIsLoading] = useState(true);

  const tradeId = searchParams.get('edit');

  const [tradeToEdit, setTradeToEdit] = useState<Trade | null>(null);
  const [loadingTrade, setLoadingTrade] = useState(!!tradeId);

  useEffect(() => {
    if (tradeId) {
      const fetchTrade = async () => {
        const trade = await getTradeById(tradeId);
        setTradeToEdit(trade);
        setLoadingTrade(false);
      };
      fetchTrade();
    } else {
      setLoadingTrade(false);
    }
  }, [tradeId]);

  const profileDocRef = useMemo(() => {
    if (!user?.uid) return null;
    return getUserProfileDocRef(user.uid);
  }, [user?.uid]);
  const { data: profile, isLoading: loadingProfile } = useLocalDoc<UserProfile>(profileDocRef);


  useEffect(() => {
    // If we are not editing a trade (tradeId is null), we are only waiting for the profile to load.
    // If we are editing, we wait for both the trade and profile to load.
    if (!tradeId) {
      setIsLoading(loadingProfile);
    } else {
      setIsLoading(loadingTrade || loadingProfile);
    }
  }, [tradeId, loadingTrade, loadingProfile]);


  const handleSaveTrade = async (tradeData: Omit<Trade, 'id'>) => {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Unable to save trade. Please refresh the page and try again.",
      });
      return;
    }

    if (!user.uid) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "User not authenticated. Please log in again.",
      });
      return;
    }

    setIsLoading(true);
    try {
      // Validate required fields
      if (!tradeData.currencyPair || !tradeData.direction) {
        throw new Error('Currency pair and direction are required.');
      }

      // Ensure date and time strings are present for TradeHistoryPage compatibility
      let dateObj: Date;
      if (tradeData.dateTime instanceof Date) {
        dateObj = tradeData.dateTime;
      } else if (typeof tradeData.dateTime === 'string') {
        dateObj = new Date(tradeData.dateTime);
        if (isNaN(dateObj.getTime())) {
          throw new Error('Invalid date format.');
        }
      } else {
        dateObj = new Date();
      }

      const date = dateObj.toISOString().split('T')[0]; // YYYY-MM-DD
      const time = dateObj.toTimeString().split(' ')[0].substring(0, 5); // HH:MM

      const tradePayload = {
        ...tradeData,
        date,
        time,
        dateTime: dateObj,
      };

      if (tradeId) {
        await updateTrade(tradeId, tradePayload);
        toast({ title: 'Success', description: 'Trade updated successfully!' });
      } else {
        await createTrade(user.uid, tradePayload as any);
        toast({ title: 'Success', description: 'Trade logged successfully!' });
      }
      router.push('/trade-history');
    } catch (error: any) {
      console.error("Error saving trade:", error);
      const errorMessage = error?.message || error?.toString() || "Could not save the trade. Please try again.";
      toast({
        variant: "destructive",
        title: "Save Failed",
        description: errorMessage,
      });
      setIsLoading(false);
    }
  };

  const handleImporterOpen = () => {
    // AI Importer is now a universal feature.
    setIsImporterOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <ReloadIcon className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <>
      <div className="flex justify-end mb-6">
        <Button
          onClick={handleImporterOpen}
          className={cn(
            "relative overflow-hidden group",
            "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg",
            "transition-all duration-300 ease-in-out",
            "hover:scale-105 hover:shadow-xl"
          )}
        >
          <span className={cn(
            "absolute inset-0 bg-white opacity-0",
            "group-hover:opacity-10 transition-opacity duration-300"
          )}></span>
          <span className="relative flex items-center">
            <UploadCloud className="mr-2 h-4 w-4" />
            AI Importer
          </span>
        </Button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <TradeForm
            trade={tradeToEdit || undefined}
            onSave={handleSaveTrade}
            onCancel={() => router.push('/trade-history')}
            onValuesChange={setFormValues}
            userProfile={profile}
          />
        </div>
        <div className="lg:col-span-1">
          <div className="sticky top-28">
            <TradeSummary values={formValues} currency={profile?.currency} />
          </div>
        </div>
      </div>
      <AIImporter
        isOpen={isImporterOpen}
        onClose={() => setIsImporterOpen(false)}
        onImportComplete={() => router.push('/trade-history')}
      />
    </>
  );
}

export default function LogTradeFormPage() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center h-64"><ReloadIcon className="h-8 w-8 animate-spin text-primary" /></div>}>
      <LogTradeFormPageContent />
    </Suspense>
  )
}
