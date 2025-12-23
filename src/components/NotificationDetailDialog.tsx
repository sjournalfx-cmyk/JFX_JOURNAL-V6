
'use client';

import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AppNotification } from '@/lib/types';
import { format } from 'date-fns';

interface NotificationDetailDialogProps {
    isOpen: boolean;
    onClose: () => void;
    notification: AppNotification;
}

export default function NotificationDetailDialog({ isOpen, onClose, notification }: NotificationDetailDialogProps) {
    if (!notification) return null;
    const notificationDate = new Date(notification.createdAt);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle className="text-xl">{notification.title}</DialogTitle>
                    <DialogDescription>
                        {format(notificationDate, "MMMM d, yyyy 'at' hh:mm a")}
                    </DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[60vh] my-4">
                    <div className="prose prose-sm dark:prose-invert max-w-none pr-4">
                        <p>{notification.message}</p>
                    </div>
                </ScrollArea>
                <DialogFooter>
                    <Button onClick={onClose}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
