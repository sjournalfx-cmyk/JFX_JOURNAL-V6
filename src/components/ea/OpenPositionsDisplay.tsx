
import React from 'react';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ArrowUpIcon, ArrowDownIcon, MinusIcon } from "lucide-react";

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

interface OpenPositionsDisplayProps {
    positions: OpenPosition[];
}

export function OpenPositionsDisplay({ positions }: OpenPositionsDisplayProps) {
    if (!positions || positions.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-8 text-center border rounded-lg bg-muted/10 border-dashed">
                <div className="p-3 rounded-full bg-muted/20 mb-3">
                    <MinusIcon className="w-6 h-6 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium">No Open Positions</h3>
                <p className="text-sm text-muted-foreground">
                    Trades currently open in MT5 will appear here.
                </p>
            </div>
        );
    }

    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Ticket</TableHead>
                        <TableHead>Symbol</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">Volume</TableHead>
                        <TableHead className="text-right">Open Price</TableHead>
                        <TableHead className="text-right">Current</TableHead>
                        <TableHead className="text-right">Swap</TableHead>
                        <TableHead className="text-right">Profit</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {positions.map((pos) => (
                        <TableRow key={pos.ticket}>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                                #{pos.ticket}
                            </TableCell>
                            <TableCell className="font-medium">{pos.symbol}</TableCell>
                            <TableCell>
                                <span
                                    className={cn(
                                        "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium",
                                        pos.type === "Buy"
                                            ? "bg-emerald-500/10 text-emerald-500"
                                            : "bg-rose-500/10 text-rose-500"
                                    )}
                                >
                                    {pos.type === "Buy" ? (
                                        <ArrowUpIcon className="w-3 h-3 mr-1" />
                                    ) : (
                                        <ArrowDownIcon className="w-3 h-3 mr-1" />
                                    )}
                                    {pos.type}
                                </span>
                            </TableCell>
                            <TableCell className="text-right">{pos.lots.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono">
                                {pos.openPrice.toFixed(5)}
                            </TableCell>
                            <TableCell className="text-right font-mono">
                                {pos.currentPrice.toFixed(5)}
                            </TableCell>
                            <TableCell className="text-right text-muted-foreground">
                                {pos.swap.toFixed(2)}
                            </TableCell>
                            <TableCell
                                className={cn(
                                    "text-right font-bold",
                                    pos.profit >= 0 ? "text-emerald-500" : "text-rose-500"
                                )}
                            >
                                {pos.profit >= 0 ? "+" : ""}
                                {pos.profit.toFixed(2)}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
