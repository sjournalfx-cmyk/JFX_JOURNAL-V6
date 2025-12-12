'use client';
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Info, Scale } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface AvgPnlCardProps {
    avgPnlPercentage?: number;
    avgWinPercentage?: number;
    avgLossPercentage?: number;
}

const AvgPnlCard: React.FC<AvgPnlCardProps> = ({
    avgPnlPercentage = 0,
    avgWinPercentage = 0,
    avgLossPercentage = 0,
}) => {
    const totalPercentage = avgWinPercentage + avgLossPercentage;
    const winRatio = totalPercentage > 0 ? (avgWinPercentage / totalPercentage) * 100 : 50;

    return (
        <Card className="h-full flex flex-col overflow-hidden relative">
            <div className="absolute top-0 right-0 p-4 opacity-10 text-purple-500">
                <Scale size={80} />
            </div>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 z-10">
                <CardTitle className="text-sm font-medium text-muted-foreground">Avg P&L</CardTitle>
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger>
                            <Info className="h-4 w-4 text-muted-foreground hover:text-foreground transition-colors" />
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Average profit percentage vs average loss percentage.</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-center z-10">
                <div className="text-3xl font-bold tracking-tight text-foreground mb-2">
                    {avgPnlPercentage > 0 ? '+' : ''}{avgPnlPercentage.toFixed(2)}%
                </div>
                <div className="space-y-1.5">
                    <Progress value={winRatio} className="h-2 [&>div]:bg-emerald-500 bg-rose-500/20" />
                    <div className="flex justify-between text-xs font-medium">
                        <span className="text-emerald-500">Avg Win: {avgWinPercentage.toFixed(2)}%</span>
                        <span className="text-rose-500">Avg Loss: {avgLossPercentage.toFixed(2)}%</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default AvgPnlCard;
