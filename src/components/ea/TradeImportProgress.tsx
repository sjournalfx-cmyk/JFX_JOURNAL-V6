
import React from 'react';
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, Loader2 } from "lucide-react";

interface TradeImportProgressProps {
    total: number;
    current: number;
    isComplete: boolean;
    currentTicket?: number;
}

export function TradeImportProgress({ total, current, isComplete, currentTicket }: TradeImportProgressProps) {
    const percentage = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;

    return (
        <div className="space-y-4 p-4 border rounded-lg bg-card">
            <div className="flex items-center justify-between">
                <h4 className="font-medium text-sm">
                    {isComplete ? "Import Complete" : "Importing Trades..."}
                </h4>
                <span className="text-xs text-muted-foreground">
                    {current} / {total}
                </span>
            </div>

            <Progress value={percentage} className="h-2" />

            <div className="flex items-center gap-2 text-xs text-muted-foreground h-5">
                {isComplete ? (
                    <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        <span className="text-emerald-500">All trades imported successfully</span>
                    </>
                ) : (
                    <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>Processing ticket #{currentTicket}...</span>
                    </>
                )}
            </div>
        </div>
    );
}
