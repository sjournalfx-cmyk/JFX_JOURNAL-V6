
import React from 'react';
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Activity, CheckCircle2, XCircle, AlertCircle } from "lucide-react";

export type TimelineEvent = {
    id: string;
    type: 'sync' | 'heartbeat' | 'error' | 'info';
    timestamp: number;
    message: string;
    details?: string;
};

interface ConnectionTimelineProps {
    events: TimelineEvent[];
}

export function ConnectionTimeline({ events }: ConnectionTimelineProps) {
    if (events.length === 0) {
        return (
            <div className="text-center py-8 text-muted-foreground text-sm">
                No events recorded yet.
            </div>
        );
    }

    return (
        <ScrollArea className="h-[300px] pr-4">
            <div className="space-y-4">
                {events.map((event, index) => (
                    <div key={event.id} className="flex gap-3 relative">
                        {/* Connector Line */}
                        {index < events.length - 1 && (
                            <div className="absolute left-[11px] top-8 bottom-[-16px] w-[2px] bg-border" />
                        )}

                        <div className={cn(
                            "relative z-10 w-6 h-6 rounded-full flex items-center justify-center border-2 bg-background shrink-0",
                            event.type === 'sync' && "border-emerald-500 text-emerald-500",
                            event.type === 'heartbeat' && "border-blue-500 text-blue-500",
                            event.type === 'error' && "border-rose-500 text-rose-500",
                            event.type === 'info' && "border-amber-500 text-amber-500",
                        )}>
                            {event.type === 'sync' && <CheckCircle2 className="w-3 h-3" />}
                            {event.type === 'heartbeat' && <Activity className="w-3 h-3" />}
                            {event.type === 'error' && <XCircle className="w-3 h-3" />}
                            {event.type === 'info' && <AlertCircle className="w-3 h-3" />}
                        </div>

                        <div className="flex-1 pt-0.5">
                            <div className="flex items-center justify-between mb-1">
                                <span className={cn(
                                    "text-sm font-medium",
                                    event.type === 'sync' && "text-emerald-500",
                                    event.type === 'heartbeat' && "text-blue-500",
                                    event.type === 'error' && "text-rose-500",
                                    event.type === 'info' && "text-amber-500",
                                )}>
                                    {event.message}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    {new Date(event.timestamp).toLocaleTimeString()}
                                </span>
                            </div>
                            {event.details && (
                                <p className="text-xs text-muted-foreground bg-muted/30 p-2 rounded border">
                                    {event.details}
                                </p>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </ScrollArea>
    );
}
