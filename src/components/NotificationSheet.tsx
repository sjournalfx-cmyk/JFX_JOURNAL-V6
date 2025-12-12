
'use client';

import React, { useMemo, useCallback, useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Award, ShieldCheck, Gavel, AlertTriangle, CheckCircle, Lock, Loader2, Bell, Goal, Lightbulb as LightBulbIcon, Eye, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFirebase } from '@/firebase';
import { updateNotificationAsRead, markAllNotificationsAsRead, deleteNotification } from '@/lib/firebase/notification-service';
import { AppNotification } from '@/lib/types';
import { formatDistanceToNow } from 'date-fns';
import { Timestamp } from 'firebase/firestore';
import NotificationDetailDialog from './NotificationDetailDialog';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useIsMobile } from '@/hooks/use-mobile';


const iconMap: { [key: string]: React.ElementType } = {
  Award,
  Lightbulb: LightBulbIcon,
  ShieldCheck,
  Gavel,
  AlertTriangle,
  CheckCircle,
  Lock,
  Goal,
  system: Gavel,
  motivational: Award,
  coaching: LightBulbIcon,
  discipline: ShieldCheck,
  goal: Goal,
};

const iconClassMap: { [key: string]: string } = {
  motivational: 'bg-primary/10 text-primary',
  coaching: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400',
  discipline: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
  system: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
  goal: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
};

interface NotificationSheetProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
}

export default function NotificationSheet({ isOpen, onClose, notifications }: NotificationSheetProps) {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  const [selectedNotification, setSelectedNotification] = useState<AppNotification | null>(null);
  const [swipeState, setSwipeState] = useState<Record<string, { x: number, startX: number }>>({});
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const isMobile = useIsMobile();

  const handleNotificationClick = async (notification: AppNotification) => {
    setSelectedNotification(notification);
    if (!notification.read && firestore && user) {
      await updateNotificationAsRead(firestore, user.uid, notification.id);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!firestore || !user) return;
    await markAllNotificationsAsRead(firestore, user.uid);
  };

  const confirmDelete = useCallback(async () => {
    if (!firestore || !user || !itemToDelete) return;
    setIsDeleting(true);
    try {
      await deleteNotification(firestore, user.uid, itemToDelete);
      toast({ title: 'Notification deleted' });
      setItemToDelete(null);
    } catch (error) {
      toast({ title: 'Error', description: 'Could not delete notification.', variant: 'destructive' });
    } finally {
        setIsDeleting(false);
    }
  }, [firestore, user, itemToDelete, toast]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>, id: string) => {
    if (!isMobile) return;
    const startX = e.touches[0].clientX;
    setSwipeState(prev => ({ ...prev, [id]: { x: 0, startX } }));
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>, id: string) => {
    if (!isMobile || !swipeState[id]) return;
    const currentX = e.touches[0].clientX;
    const deltaX = currentX - swipeState[id].startX;
    // Only allow swiping to the left, and cap it
    const newX = Math.max(-120, Math.min(0, deltaX));
    setSwipeState(prev => ({ ...prev, [id]: { ...prev[id], x: newX } }));
  };

  const handleTouchEnd = (id: string) => {
    if (!isMobile) return;
    const swipeData = swipeState[id];
    if (!swipeData) return;

    // Threshold to trigger delete confirmation
    if (swipeData.x < -100) {
      setItemToDelete(id);
    }
    
    // Reset swipe state to snap back
    setSwipeState(prev => {
        const newState = { ...prev };
        delete newState[id];
        return newState;
    });
  };
  
  const groupedNotifications = useMemo(() => {
    if (!notifications) return {};
    const sortedNotifications = [...notifications].sort((a, b) => {
        const timeA = a.createdAt?.seconds || 0;
        const timeB = b.createdAt?.seconds || 0;
        return timeB - timeA;
    });

    return sortedNotifications.reduce((acc, notif) => {
      const category = notif.category || 'system';
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(notif);
      return acc;
    }, {} as { [key: string]: AppNotification[] });
  }, [notifications]);

  return (
    <>
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent className="w-full sm:max-w-md flex flex-col p-0 sm:p-6">
          <SheetHeader className="p-6 sm:p-0 pb-4">
            <div className="flex justify-between items-center">
              <SheetTitle>Notifications</SheetTitle>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleMarkAllAsRead} 
                className="text-xs h-8 px-3 hover:bg-accent transition-colors"
              >
                Mark all as read
              </Button>
            </div>
            <SheetDescription>Your recent account activity.</SheetDescription>
            {isMobile && notifications && notifications.length > 0 && (
              <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                <span>💡</span>
                <span>Swipe left on a notification to delete it</span>
              </p>
            )}
          </SheetHeader>
          <ScrollArea className="flex-1 -mx-6 sm:mx-0">
            <div className="space-y-6 px-6">
              {notifications && notifications.length > 0 ? (
                Object.entries(groupedNotifications).map(([category, notifs]) => (
                  <div key={category}>
                    <h3 className="text-md font-semibold mb-3 text-foreground capitalize">{category}</h3>
                    <div className="space-y-3">
                      {notifs.map((notification) => {
                        const Icon = iconMap[notification.icon || notification.category || 'Lightbulb'] || LightBulbIcon;
                         const timeAgo = notification.createdAt?.seconds
                          ? formatDistanceToNow(new Date(notification.createdAt.seconds * 1000), { addSuffix: true })
                          : 'just now';
                        const currentSwipe = swipeState[notification.id] || { x: 0 };
                        const opacity = 1 - Math.abs(currentSwipe.x) / 120;

                        return (
                           <div key={notification.id} className="relative overflow-hidden rounded-lg">
                                <div className="absolute inset-y-0 right-0 flex items-center justify-end bg-destructive" style={{ width: `${-currentSwipe.x}px` }}>
                                    <Trash2 className="h-5 w-5 text-white mx-4" />
                                </div>
                                <div
                                    onTouchStart={(e) => handleTouchStart(e, notification.id)}
                                    onTouchMove={(e) => handleTouchMove(e, notification.id)}
                                    onTouchEnd={() => handleTouchEnd(notification.id)}
                                    style={{ transform: `translateX(${currentSwipe.x}px)`, opacity: opacity, transition: 'transform 0.3s ease' }}
                                    className="w-full bg-card"
                                >
                                    <Card
                                        className={cn(
                                        'shadow-sm hover:shadow-md transition-all duration-300 border w-full rounded-lg cursor-pointer',
                                        notification.read ? 'bg-card/50 opacity-75' : 'bg-card border-primary/20',
                                        'hover:border-primary/40 active:scale-[0.98]'
                                        )}
                                        onClick={() => handleNotificationClick(notification)}
                                    >
                                        <CardContent className="p-3 flex items-start space-x-3">
                                        {!notification.read && (
                                            <div className="w-2 h-2 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                                        )}
                                        <div className={cn("p-2 rounded-full flex-shrink-0", iconClassMap[notification.category || 'system'], notification.read && "opacity-60")}>
                                            <Icon className="h-5 w-5" />
                                        </div>
                                        <div className="flex-grow min-w-0">
                                            <p className="font-semibold text-sm text-foreground truncate">{notification.title}</p>
                                            <p className="text-xs text-muted-foreground truncate">{notification.message}</p>
                                            <span className="text-xs text-muted-foreground/80 mt-1 block">{timeAgo}</span>
                                        </div>
                                        <div className="flex flex-col items-center gap-1 self-center">
                                            <Button variant="ghost" size="icon" className="h-7 w-7 mt-auto opacity-0 group-hover:opacity-100">
                                                <Eye className="h-4 w-4" />
                                            </Button>
                                        </div>
                                        </CardContent>
                                    </Card>
                                </div>
                           </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-16">
                  <Bell className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold">No New Notifications</h3>
                  <p className="text-muted-foreground mt-2 text-sm">You're all caught up!</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!itemToDelete} onOpenChange={(open) => !open && setItemToDelete(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>This action cannot be undone. This will permanently delete this notification.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90" disabled={isDeleting}>
                    {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                    Delete
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {selectedNotification && (
          <NotificationDetailDialog
            isOpen={!!selectedNotification}
            onClose={() => setSelectedNotification(null)}
            notification={selectedNotification}
          />
      )}
    </>
  );
}
