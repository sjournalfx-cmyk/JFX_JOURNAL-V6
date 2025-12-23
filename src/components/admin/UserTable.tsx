
'use client';

import React, { useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Loader2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent
} from '@/components/ui/dropdown-menu';
import { UserProfile } from '@/lib/types';
import { format, formatDistanceToNow, differenceInMinutes } from 'date-fns';
import { formatCurrency } from '@/lib/trading-utils';
import { cn } from '@/lib/utils';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../ui/alert-dialog';
import { useSupabase } from '@/lib/supabase/provider';
import { useToast } from '@/hooks/use-toast';
import { deleteUser, updateUserPlan } from '@/lib/storage/admin-storage-service';


interface UserTableProps {
  users: UserProfile[];
  onActionComplete: () => void;
}

export default function UserTable({ users, onActionComplete }: UserTableProps) {
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdatingPlan, setIsUpdatingPlan] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<UserProfile | null>(null);

  const formatJoinDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    const date = new Date(timestamp);
    return format(date, 'MMM d, yyyy');
  };

  const formatLastLogin = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    const date = new Date(timestamp);
    return formatDistanceToNow(date, { addSuffix: true });
  };

  const isUserOnline = (lastLogin: any) => {
    if (!lastLogin) return false;
    const lastLoginDate = new Date(lastLogin);
    const minutesSinceLogin = differenceInMinutes(new Date(), lastLoginDate);
    return minutesSinceLogin < 15;
  };

  const handleDeleteClick = (user: UserProfile) => {
    setUserToDelete(user);
  };

  const confirmDelete = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    try {
      await deleteUser(userToDelete.uid);
      toast({ title: 'Success', description: `User ${userToDelete.displayName} has been deleted.` });
      onActionComplete();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to delete user.' });
    } finally {
      setIsDeleting(false);
      setUserToDelete(null);
    }
  };

  const handlePlanChange = async (userId: string, plan: 'free' | 'pro' | 'premium') => {
    setIsUpdatingPlan(userId);
    try {
      await updateUserPlan(userId, plan);
      toast({ title: 'Success', description: `User plan updated to ${plan}.` });
      onActionComplete();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to update user plan.' });
    } finally {
      setIsUpdatingPlan(null);
    }
  }

  const getPlanBadgeVariant = (plan?: string): 'default' | 'secondary' | 'outline' | 'destructive' => {
    switch (plan) {
      case 'pro':
        return 'default';
      case 'premium':
        return 'destructive';
      default:
        return 'outline';
    }
  }


  return (
    <>
      <div className="w-full overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-[250px]">User</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Balance</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead>Last Login</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => {
              const online = isUserOnline(user.lastLogin);
              return (
                <TableRow key={user.uid}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <Avatar>
                          <AvatarImage src={user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`} alt={user.displayName} />
                          <AvatarFallback>{user.displayName?.[0] || 'U'}</AvatarFallback>
                        </Avatar>
                        <span
                          className={cn(
                            'absolute bottom-0 right-0 block h-3 w-3 rounded-full border-2 border-background',
                            online ? 'bg-green-500' : 'bg-gray-400'
                          )}
                        />
                      </div>
                      <div>
                        <p className="font-medium">{user.displayName || (user.full_name as string)}</p>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getPlanBadgeVariant(user.plan)} className="capitalize">{user.plan || 'Free'}</Badge>
                  </TableCell>
                  <TableCell>{formatCurrency(user.accountBalance || 0, user.currency || 'USD')}</TableCell>
                  <TableCell>{formatJoinDate(user.createdAt || user.created_at)}</TableCell>
                  <TableCell>{formatLastLogin(user.lastLogin)}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0" disabled={isUpdatingPlan === user.uid}>
                          <span className="sr-only">Open menu</span>
                          {isUpdatingPlan === user.uid ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem>View Profile</DropdownMenuItem>
                        <DropdownMenuItem>Edit User</DropdownMenuItem>
                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger>Change Plan</DropdownMenuSubTrigger>
                          <DropdownMenuSubContent>
                            <DropdownMenuItem onClick={() => handlePlanChange(user.uid, 'free')}>Set to Free</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handlePlanChange(user.uid, 'pro')}>Set to Pro</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handlePlanChange(user.uid, 'premium')}>Set to Premium</DropdownMenuItem>
                          </DropdownMenuSubContent>
                        </DropdownMenuSub>
                        <DropdownMenuItem>Suspend User</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => handleDeleteClick(user)}
                        >
                          Delete User
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={!!userToDelete} onOpenChange={(open) => !open && setUserToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the user <span className="font-bold">{userToDelete?.displayName}</span> and all of their data, including trades, notes, and goals. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90" disabled={isDeleting}>
              {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Delete User
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
