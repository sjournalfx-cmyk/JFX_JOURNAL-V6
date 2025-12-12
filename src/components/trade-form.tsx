"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Calendar as CalendarIcon, Loader2, Star, Info, TrendingUp, Shield, BarChart3, ChevronLeft, ChevronRight, UploadCloud, Camera, X, Tag, AlertCircle, Mic, Lock } from "lucide-react";
import { format, startOfMonth, endOfMonth, setHours, setMinutes } from "date-fns";
import { tradeSchema, type Trade, type UserProfile } from "@/lib/types";
import { useState, useEffect, useMemo, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
// Removed Firestore imports - now using localStorage
import { useFirebase, useCollection, useMemoFirebase } from "@/firebase";
import { getUserNotesQuery } from "@/lib/firebase/trading-service";
import { Note } from "@/lib/types";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ClipboardList } from "lucide-react";
import { Badge } from "./ui/badge";
import posthog from 'posthog-js';
import { commonCurrencyPairs } from "@/lib/trading-utils";
import VoiceRecorder from "./VoiceRecorder";
import Link from "next/link";


interface TradeFormProps {
  trade?: Trade;
  onSave: (trade: Omit<Trade, 'id'>) => void;
  onCancel: () => void;
  onValuesChange?: (values: Partial<Trade>) => void;
  userProfile?: UserProfile | null;
}

const defaultValues = {
  currencyPair: "",
  dateTime: new Date(),
  direction: "Long" as const,
  entryPrice: "" as unknown as number,
  exitPrice: "" as unknown as number,
  stopLoss: "" as unknown as number,
  takeProfit: "" as unknown as number,
  outcome: "win" as const,
  pnl: 0,
  mindset: "neutral" as const,
  adherence: "exact" as const,
  starRating: 3,
  positionSize: 1 as unknown as number,
  tradingStrategy: "",
  detailedNotes: "",
  entryComment: "",
  exitComment: "",
  deviationExplanation: "",
  mediaUrls: [],
  tags: [],
  linkedRules: [],
  voiceMemoUrl: null,
  beforeScreenshotUrl: null,
  afterScreenshotUrl: null,
  tradingMistake: "",
  tradingSession: undefined,
};

const stepFields: string[][] = [
    ['currencyPair', 'dateTime', 'tradingSession'],
    ['direction', 'entryPrice', 'exitPrice', 'outcome', 'pnl', 'beforeScreenshotUrl', 'afterScreenshotUrl'],
    ['positionSize', 'stopLoss', 'takeProfit', 'tradingStrategy'],
    ['mindset', 'adherence', 'starRating', 'entryComment', 'exitComment', 'detailedNotes', 'deviationExplanation', 'linkedRules', 'tags', 'voiceMemoUrl', 'tradingMistake'],
];

const MONTHLY_TRADE_LIMIT_FREE = 50;

const tradingMistakes = [
    "Overtrading",
    "Early Exit",
    "Late Entry",
    "Ignored Stop Loss",
    "Revenge Trade",
    "Wrong Position Size",
    "Ignored Setup",
    "FOMO Entry",
    "No Plan",
    "Other"
];

export function TradeForm({ trade, onSave, onCancel, onValuesChange, userProfile }: TradeFormProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const { toast } = useToast();
  const { user } = useFirebase();
  const [tagInput, setTagInput] = useState("");
  const [monthlyTradeCount, setMonthlyTradeCount] = useState(0);
  const [isLoadingTradeCount, setIsLoadingTradeCount] = useState(true);

  // All users have premium access - no restrictions
  const isFreePlan = false;
  const isPremiumOrPro = true;
  const tradeLimitExceeded = false;
  
  const form = useForm<z.infer<typeof tradeSchema>>({
    resolver: zodResolver(tradeSchema),
    defaultValues: defaultValues,
    mode: "onChange",
  });

  const notesQuery = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return getUserNotesQuery(null, user.uid);
  }, [user?.uid]);
  
  // Monthly trade limit removed - all users have premium access
  useEffect(() => {
    setIsLoadingTradeCount(false);
  }, []);


  const { data: notes } = useCollection<Note>(notesQuery);

  const preTradeChecklists = useMemo(() => {
    return notes?.filter(note => note.type === 'checklist' && note.isActive) || [];
  }, [notes]);

  const activeRules = useMemo(() => {
    return notes?.filter(note => note.type === 'rule' && note.isActive) || [];
  }, [notes]);

  const totalSteps = 4;
  const steps = [
    { id: 1, title: 'Basic Info', icon: Info },
    { id: 2, title: 'Trade Execution', icon: TrendingUp },
    { id: 3, title: 'Risk Management', icon: Shield },
    { id: 4, title: 'Analysis & Review', icon: BarChart3 },
  ];

  useEffect(() => {
    if (trade) {
        const tradeDate = trade.dateTime
          ? new Date(trade.dateTime)
          : new Date();

        // Normalize direction to match schema (Long/Short with capital letters)
        const normalizedDirection = trade.direction 
          ? trade.direction.charAt(0).toUpperCase() + trade.direction.slice(1).toLowerCase()
          : "Long";

        form.reset({
            ...defaultValues,
            ...trade,
            direction: normalizedDirection === "Long" || normalizedDirection === "Short" ? normalizedDirection : "Long",
            pnl: trade.pnl ?? 0,
            entryPrice: typeof trade.entryPrice === 'number' ? trade.entryPrice : 0,
            exitPrice: typeof trade.exitPrice === 'number' ? trade.exitPrice : 0,
            stopLoss: typeof trade.stopLoss === 'number' ? trade.stopLoss : 0,
            takeProfit: typeof trade.takeProfit === 'number' ? trade.takeProfit : 0,
            dateTime: tradeDate,
            linkedRules: trade.linkedRules ?? [],
            tags: trade.tags ?? [],
            voiceMemoUrl: trade.voiceMemoUrl ?? null,
            beforeScreenshotUrl: trade.beforeScreenshotUrl ?? null,
            afterScreenshotUrl: trade.afterScreenshotUrl ?? null,
            tradingMistake: trade.tradingMistake ?? '',
        });
    } else {
        form.reset(defaultValues);
    }
  }, [trade, form]);

  useEffect(() => {
    const subscription = form.watch((values, { name }) => {
      try {
        onValuesChange?.(values as Partial<Trade>);
        
        const pnlValue = typeof values.pnl === 'number' 
          ? values.pnl 
          : (typeof values.pnl === 'string' ? parseFloat(values.pnl) : NaN);

        if (name === "pnl" && !isNaN(pnlValue) && isFinite(pnlValue)) {
          if (pnlValue > 0 && values.outcome !== "win") {
            form.setValue("outcome", "win");
          } else if (pnlValue < 0 && values.outcome !== "loss") {
            form.setValue("outcome", "loss");
          } else if (pnlValue === 0 && values.outcome !== "breakeven") {
            form.setValue("outcome", "breakeven");
          }
        }

        if (name === "outcome" && values.pnl !== undefined && values.pnl !== null) {
          const currentPnl = typeof values.pnl === 'string' ? parseFloat(values.pnl) : (typeof values.pnl === 'number' ? values.pnl : NaN);
          if (isNaN(currentPnl) || !isFinite(currentPnl)) return;
          
          if (values.outcome === "win" && currentPnl < 0) {
            form.setValue("pnl", Math.abs(currentPnl));
          } else if (values.outcome === "loss" && currentPnl > 0) {
            form.setValue("pnl", -Math.abs(currentPnl));
          } else if (values.outcome === "breakeven" && currentPnl !== 0) {
            form.setValue("pnl", 0);
          }
        }
      } catch (error) {
        console.error('Error in form watch handler:', error);
      }
    });
    return () => subscription.unsubscribe();
  }, [form, onValuesChange]);


  const nextStep = async () => {
    const fieldsToValidate = stepFields[currentStep - 1];
    const isValid = await form.trigger(fieldsToValidate as any);
    if (isValid && currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
    if (!isValid) {
      toast({
        title: "Incomplete Step",
        description: "Please fill out all required fields before proceeding.",
        variant: "destructive",
      });
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSave = async () => {
    const isFormValid = await form.trigger();
    const finalStepFields = stepFields[totalSteps - 1];
    const isFinalStepValid = await form.trigger(finalStepFields as any);

    if (!isFinalStepValid) {
        toast({
            title: "Missing Analysis",
            description: "Please complete the 'Analysis & Review' section before saving.",
            variant: "destructive",
        });
        return;
    }

    if (isFormValid) {
      const values = form.getValues();
      onSave(values);
      if (trade) {
        posthog.capture('trade_updated', {
          currency_pair: values.currencyPair,
          outcome: values.outcome,
        });
      } else {
        posthog.capture('trade_logged', {
          currency_pair: values.currencyPair,
          outcome: values.outcome,
        });
      }
    } else {
      toast({
        title: "Incomplete Form",
        description: "Please fill out all required fields before saving.",
        variant: "destructive",
      });
    }
  };
  
  const handleAddTag = () => {
    if (tagInput.trim() !== "") {
      const currentTags = form.getValues("tags") || [];
      if (!currentTags.includes(tagInput.trim())) {
        form.setValue("tags", [...currentTags, tagInput.trim()]);
        setTagInput("");
      }
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const currentTags = form.getValues("tags") || [];
    form.setValue("tags", currentTags.filter(tag => tag !== tagToRemove));
  };


  return (
    <Form {...form}>
      <form className="space-y-6">


        {preTradeChecklists.length > 0 && currentStep === 1 && (
          <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20 animate-fade-in">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
                <ClipboardList className="h-5 w-5" />
                Pre-Trade Checklist
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {preTradeChecklists.map((checklist) => (
                <div key={checklist.id} className="space-y-2">
                  <h4 className="font-medium text-sm text-amber-900 dark:text-amber-100">{checklist.title}</h4>
                  <div
                    className="text-sm text-amber-800 dark:text-amber-200 prose prose-sm dark:prose-invert max-w-none [&_ul]:list-none [&_ul]:p-0"
                    dangerouslySetInnerHTML={{
                      __html: checklist.content.replace(/<li>/g, '<li class="flex items-center">')
                    }}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <div className="mb-8">
            <ol className="flex items-center w-full">
                {steps.map((step, index) => (
                    <li key={step.id} className={cn("flex w-full items-center", index < steps.length - 1 ? "after:content-[''] after:w-full after:h-1 after:border-b after:border-border after:border-4 after:inline-block" : "")}>
                        <div className={cn("flex items-center justify-center w-10 h-10 rounded-full lg:h-12 lg:w-12 shrink-0 transition-colors duration-300", currentStep >= step.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                            <step.icon className="w-5 h-5" />
                        </div>
                    </li>
                ))}
            </ol>
        </div>

        {currentStep === 1 && (
          <Card className="animate-fade-in">
            <CardHeader>
              <div>
                <CardTitle>Basic Information</CardTitle>
                <CardDescription>Start with the core details of your trade.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField control={form.control} name="currencyPair" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Currency Pair</FormLabel>
                      <FormControl>
                        <div>
                          <Input placeholder="e.g., EUR/USD" {...field} list="currency-pairs" />
                          <datalist id="currency-pairs">
                            {commonCurrencyPairs.map(pair => <option key={pair} value={pair} />)}
                          </datalist>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                )}/>
                <FormField control={form.control} name="dateTime" render={({ field }) => {
                    const dateValue = field.value instanceof Date ? field.value : (field.value ? new Date(field.value) : new Date());
                    return (
                    <FormItem>
                        <FormLabel>Date & Time</FormLabel>
                        <div className="flex gap-2">
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant={"outline"} className={cn("w-[240px] justify-start text-left font-normal", !field.value && "text-muted-foreground")}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {field.value ? format(dateValue, "PPP") : <span>Pick a date</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar mode="single" selected={dateValue} onSelect={(date) => {
                                        if (date) {
                                            const current = dateValue;
                                            const newDate = setMinutes(setHours(date, current.getHours()), current.getMinutes());
                                            field.onChange(newDate);
                                        }
                                    }} initialFocus />
                                </PopoverContent>
                            </Popover>
                            <div className="flex items-center gap-1">
                                <Input type="number" min="0" max="23" className="w-16" placeholder="HH" defaultValue={dateValue.getHours()} onChange={(e) => {
                                    const current = dateValue;
                                    field.onChange(setHours(current, parseInt(e.target.value) || 0));
                                }} />
                                <span>:</span>
                                <Input type="number" min="0" max="59" className="w-16" placeholder="MM" defaultValue={dateValue.getMinutes()} onChange={(e) => {
                                    const current = dateValue;
                                    field.onChange(setMinutes(current, parseInt(e.target.value) || 0));
                                }} />
                            </div>
                        </div>
                        <FormMessage />
                    </FormItem>
                )}}/>
                 <FormField
                  control={form.control}
                  name="tradingSession"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Trading Session</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select trading session" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="London">London</SelectItem>
                          <SelectItem value="New York">New York</SelectItem>
                          <SelectItem value="Tokyo">Tokyo</SelectItem>
                          <SelectItem value="Sydney">Sydney</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {currentStep === 2 && (
          <Card className="animate-fade-in">
            <CardHeader><CardTitle>Trade Execution</CardTitle></CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                <FormField control={form.control} name="entryPrice" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Entry Price</FormLabel>
                      <FormControl><Input type="number" step="any" placeholder="1.08500" {...field} onChange={e => field.onChange(e.target.value === '' ? '' : parseFloat(e.target.value))} /></FormControl>
                      <FormMessage />
                    </FormItem>
                )}/>
                <FormField control={form.control} name="exitPrice" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Exit Price</FormLabel>
                      <FormControl><Input type="number" step="any" placeholder="1.09000" {...field} onChange={e => field.onChange(e.target.value === '' ? '' : parseFloat(e.target.value))} /></FormControl>
                      <FormMessage />
                    </FormItem>
                )}/>
                <FormField control={form.control} name="direction" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Direction</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select direction" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="Long">Long</SelectItem>
                          <SelectItem value="Short">Short</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                )}/>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField control={form.control} name="pnl" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Profit/Loss</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="any"
                        placeholder="e.g. 250.75"
                        {...field}
                        onChange={e => field.onChange(e.target.value === '' ? '' : parseFloat(e.target.value))}
                      />
                    </FormControl>
                    <FormDescription>
                      Enter the total profit or loss for this trade.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}/>
                <FormField control={form.control} name="outcome" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Outcome</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select outcome" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="win">Win</SelectItem>
                          <SelectItem value="loss">Loss</SelectItem>
                          <SelectItem value="breakeven">Break Even</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                )}/>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField control={form.control} name="beforeScreenshotUrl" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Before Screenshot URL</FormLabel>
                    <FormControl>
                      <Input type="url" placeholder="https://example.com/before-trade.png" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormDescription>
                      URL of a screenshot taken before entering the trade.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}/>
                <FormField control={form.control} name="afterScreenshotUrl" render={({ field }) => (
                  <FormItem>
                    <FormLabel>After Screenshot URL</FormLabel>
                    <FormControl>
                      <Input type="url" placeholder="https://example.com/after-trade.png" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormDescription>
                      URL of a screenshot taken after exiting the trade.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}/>
              </div>
            </CardContent>
          </Card>
        )}

        {currentStep === 3 && (
          <Card className="animate-fade-in">
            <CardHeader><CardTitle>Risk &amp; Strategy</CardTitle></CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <FormField control={form.control} name="positionSize" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Position Size (Lots)</FormLabel>
                      <FormControl><Input type="number" step="any" placeholder="1.0" {...field} onChange={e => field.onChange(e.target.value === '' ? '' : parseFloat(e.target.value))} /></FormControl>
                      <FormMessage />
                    </FormItem>
                )}/>
                <FormField control={form.control} name="stopLoss" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Stop Loss</FormLabel>
                      <FormControl><Input type="number" step="any" placeholder="1.08200" {...field} onChange={e => field.onChange(e.target.value === '' ? '' : parseFloat(e.target.value))} /></FormControl>
                      <FormMessage />
                    </FormItem>
                )}/>
                <FormField control={form.control} name="takeProfit" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Take Profit</FormLabel>
                      <FormControl><Input type="number" step="any" placeholder="1.09500" {...field} onChange={e => field.onChange(e.target.value === '' ? '' : parseFloat(e.target.value))} /></FormControl>
                      <FormMessage />
                    </FormItem>
                )}/>
              </div>
              <FormField control={form.control} name="tradingStrategy" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Trading Strategy</FormLabel>
                    <FormControl><Input placeholder="e.g., Supply & Demand" {...field} value={field.value ?? ''}/></FormControl>
                    <FormMessage />
                  </FormItem>
              )}/>
            </CardContent>
          </Card>
        )}

        {currentStep === 4 && (
          <Card className="animate-fade-in">
            <CardHeader><CardTitle>Analysis &amp; Review</CardTitle></CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField control={form.control} name="mindset" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mindset/Psychology</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="How did you feel?" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="confident">Confident</SelectItem>
                          <SelectItem value="hesitant">Hesitant</SelectItem>
                          <SelectItem value="anxious">Anxious</SelectItem>
                          <SelectItem value="fomo">FOMO</SelectItem>
                          <SelectItem value="neutral">Neutral</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                )}/>
                <FormField control={form.control} name="adherence" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Plan Adherence</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Did you follow your plan?" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="exact">Followed Exactly</SelectItem>
                          <SelectItem value="minor">Minor Deviation</SelectItem>
                          <SelectItem value="major">Major Deviation</SelectItem>
                          <SelectItem value="none">No Plan</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                )}/>
              </div>

                <FormField
                    control={form.control}
                    name="tradingMistake"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Trading Mistake</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value ?? "none"}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Select a mistake (if any)" /></SelectTrigger></FormControl>
                                <SelectContent>
                                    <SelectItem value="none">None</SelectItem>
                                    {tradingMistakes.map(mistake => (
                                        <SelectItem key={mistake} value={mistake}>{mistake}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />
              
              {(form.watch('adherence') === 'minor' || form.watch('adherence') === 'major') && (
                <FormField control={form.control} name="deviationExplanation" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reason for Deviation</FormLabel>
                      <FormControl><Textarea placeholder="Why did you deviate from your plan?" {...field} value={field.value ?? ''} /></FormControl>
                      <FormMessage />
                    </FormItem>
                )}/>
              )}

              <FormField control={form.control} name="entryComment" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Entry Comment</FormLabel>
                    <FormControl><Textarea placeholder="Describe your rationale for entering the trade..." {...field} value={field.value ?? ''} /></FormControl>
                    <FormMessage />
                  </FormItem>
              )}/>
              <FormField control={form.control} name="exitComment" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Exit Comment</FormLabel>
                    <FormControl><Textarea placeholder="Describe why you exited the trade..." {...field} value={field.value ?? ''} /></FormControl>
                    <FormMessage />
                  </FormItem>
              )}/>
              
              <FormField
                control={form.control}
                name="voiceMemoUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Voice Memo</FormLabel>
                    <FormControl>
                        <VoiceRecorder 
                            onSave={(audioUrl) => field.onChange(audioUrl)}
                            initialUrl={field.value}
                        />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="tags"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tags</FormLabel>
                    <FormControl>
                      <div className="flex items-center gap-2">
                        <Input
                          placeholder="Add a tag and press Enter"
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddTag();
                            }
                          }}
                        />
                        <Button type="button" variant="outline" onClick={handleAddTag}>Add Tag</Button>
                      </div>
                    </FormControl>
                    <div className="flex flex-wrap gap-2 pt-2">
                        {field.value?.map((tag) => (
                            <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                                {tag}
                                <button type="button" onClick={() => handleRemoveTag(tag)} className="ml-1 rounded-full hover:bg-muted-foreground/20">
                                    <X className="h-3 w-3" />
                                </button>
                            </Badge>
                        ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {activeRules.length > 0 && (
                <FormField
                  control={form.control}
                  name="linkedRules"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Rules Adherence</FormLabel>
                      <FormControl>
                          <div className="p-4 border rounded-md bg-background space-y-2">
                            {activeRules.map((rule) => (
                              <FormItem
                                key={rule.id}
                                className="flex flex-row items-start space-x-3 space-y-0"
                              >
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(rule.id)}
                                    onCheckedChange={(checked) => {
                                      const updatedRules = checked
                                        ? [...(field.value || []), rule.id]
                                        : field.value?.filter(
                                            (value) => value !== rule.id
                                          );
                                      field.onChange(updatedRules);
                                    }}
                                  />
                                </FormControl>
                                <FormLabel className="font-normal">
                                  {rule.title}
                                </FormLabel>
                              </FormItem>
                            ))}
                          </div>
                      </FormControl>
                      <FormDescription>
                        Select all the rules you followed for this trade.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <FormField control={form.control} name="detailedNotes" render={({ field }) => (
                  <FormItem>
                    <FormLabel>General Notes</FormLabel>
                    <FormControl><Textarea placeholder="Additional notes, observations, lessons learned..." className="min-h-[100px]" {...field} value={field.value ?? ''} /></FormControl>
                    <FormMessage />
                  </FormItem>
              )}/>
              
              <FormItem>
                <FormLabel>Overall Trade Rating</FormLabel>
                <FormControl>
                  <div className="flex items-center space-x-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={cn(
                          "h-6 w-6 cursor-pointer transition-colors",
                          (form.watch('starRating') ?? 0) >= star
                            ? "text-yellow-400 fill-yellow-400"
                            : "text-muted-foreground"
                        )}
                        onClick={() => form.setValue('starRating', star, { shouldValidate: true, shouldDirty: true })}
                      />
                    ))}
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>

            </CardContent>
          </Card>
        )}

        <div className="flex justify-between pt-4">
            {currentStep > 1 ? (
                <Button type="button" variant="outline" onClick={prevStep} className="flex items-center gap-2">
                    <ChevronLeft className="h-4 w-4" /> Previous
                </Button>
            ) : <div></div>}
            <div className="flex gap-4">
                <Button type="button" variant="ghost" onClick={onCancel} disabled={form.formState.isSubmitting}>Cancel</Button>
                {currentStep < totalSteps ? (
                <Button type="button" onClick={nextStep} className="flex items-center gap-2">
                    Next <ChevronRight className="h-4 w-4" />
                </Button>
                ) : (
                <Button type="button" onClick={handleSave} disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    {trade ? "Update Trade" : "Save Trade"}
                </Button>
                )}
            </div>
        </div>
      </form>
    </Form>
  );
}