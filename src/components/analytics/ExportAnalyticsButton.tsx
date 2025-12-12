'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Trade, PerformanceMetrics } from '@/lib/types';
import jsPDF from 'jspdf';
import { formatCurrency } from '@/lib/trading-utils';

interface ExportAnalyticsButtonProps {
    trades: Trade[];
    metrics: PerformanceMetrics | null;
    currency: string;
}

export const ExportAnalyticsButton: React.FC<ExportAnalyticsButtonProps> = ({ trades, metrics, currency }) => {

    const exportCSV = () => {
        if (!trades.length) return;

        const headers = ['Date', 'Pair', 'Type', 'Strategy', 'Entry Price', 'Exit Price', 'Lots', 'P&L', 'Commission', 'Swap'];
        const csvContent = [
            headers.join(','),
            ...trades.map(t => [
                t.dateTime,
                t.symbol,
                t.type,
                t.tradingStrategy || '',
                t.entryPrice,
                t.exitPrice,
                t.lots,
                t.pnl,
                t.commission,
                t.swap
            ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `trading_data_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const exportPDF = () => {
        const doc = new jsPDF();

        // Title
        doc.setFontSize(20);
        doc.text('Trading Performance Report', 20, 20);

        doc.setFontSize(12);
        doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 30);

        // Metrics Summary
        if (metrics) {
            doc.setFontSize(16);
            doc.text('Summary', 20, 45);

            doc.setFontSize(12);
            doc.text(`Net Return: ${metrics.netReturn.toFixed(2)}%`, 20, 55);
            doc.text(`Win Rate: ${metrics.winRate.toFixed(2)}%`, 20, 65);
            doc.text(`Profit Factor: ${metrics.profitFactor.toFixed(2)}`, 20, 75);
            doc.text(`Total Trades: ${metrics.totalTrades}`, 20, 85);
            doc.text(`Total P&L: ${formatCurrency(trades.reduce((sum, t) => sum + (t.pnl || 0), 0), currency)}`, 20, 95);
        }

        // Recent Trades
        doc.setFontSize(16);
        doc.text('Recent Trades (Last 10)', 20, 115);

        let y = 125;
        trades.slice(0, 10).forEach((t, i) => {
            const text = `${t.dateTime.split('T')[0]} - ${t.symbol} (${t.type}) - P&L: ${formatCurrency(t.pnl || 0, currency)}`;
            doc.setFontSize(10);
            doc.text(text, 20, y);
            y += 7;
        });

        doc.save(`trading_report_${new Date().toISOString().split('T')[0]}.pdf`);
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2">
                    <Download className="h-4 w-4" />
                    Export
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={exportCSV}>
                    Export as CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={exportPDF}>
                    Export as PDF Report
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
};
