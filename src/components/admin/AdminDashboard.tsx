
'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Users, Clock, RefreshCw, Megaphone, MessageSquare, BarChart2, CheckCircle, UserCheck, Crown, Loader2 } from 'lucide-react';
import { useSupabase } from '@/lib/supabase/provider';
import UserTable from './UserTable';
import { Button } from '../ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import CreateAnnouncementForm from './CreateAnnouncementForm';
import FeedbackManagement from './FeedbackManagement';
import FeatureUsageAnalytics from './FeatureUsageAnalytics';
import { getAllUsers, getAnnouncements, getFeedback, getAllTrades, getFeatureUsage } from '@/lib/storage/admin-storage-service';
import { Trade, UserProfile, Announcement, Feedback, FeatureUsage } from '@/lib/types';
import { differenceInHours } from 'date-fns';
import NewUsersChart from './NewUsersChart';

const StatCard = ({ title, value, icon, description }: { title: string; value: string; icon: React.ReactNode, description: string }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      {icon}
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">{value}</div>
      <p className="text-xs text-muted-foreground">{description}</p>
    </CardContent>
  </Card>
);

export default function AdminDashboard() {
  const { user } = useSupabase();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [featureUsage, setFeatureUsage] = useState<FeatureUsage[]>([]);
  const [allTrades, setAllTrades] = useState<Trade[]>([]);

  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [
        fetchedUsers,
        fetchedAnnouncements,
        fetchedFeedback,
        fetchedTrades,
        fetchedUsage
      ] = await Promise.all([
        getAllUsers(),
        getAnnouncements(),
        getFeedback(),
        getAllTrades(),
        getFeatureUsage()
      ]);

      setUsers(fetchedUsers);
      setAnnouncements(fetchedAnnouncements);
      setFeedback(fetchedFeedback);
      setAllTrades(fetchedTrades);
      setFeatureUsage(fetchedUsage);
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const isLoading = loading;

  const { freeUsers, proUsers, premiumUsers, totalUsersCount } = useMemo(() => {
    if (!users) return { freeUsers: 0, proUsers: 0, premiumUsers: 0, totalUsersCount: 0 };
    return {
      freeUsers: users.filter(u => u.plan === 'free' || !u.plan).length,
      proUsers: users.filter(u => u.plan === 'pro').length,
      premiumUsers: users.filter(u => u.plan === 'premium').length,
      totalUsersCount: users.length
    };
  }, [users]);

  const platformWinRate = useMemo(() => {
    if (!allTrades || allTrades.length === 0) return '0%';
    const winningTrades = allTrades.filter(t => (t.pnl || 0) > 0).length;
    return `${((winningTrades / allTrades.length) * 100).toFixed(1)}%`;
  }, [allTrades]);

  const recentLogins = useMemo(() => {
    if (!users) return 0;
    const now = new Date();
    return users.filter(user => {
      if (!user.lastLogin) return false;
      const lastLoginDate = new Date(user.lastLogin as string);
      return differenceInHours(now, lastLoginDate) <= 24;
    }).length;
  }, [users]);

  const stats = {
    totalUsers: totalUsersCount.toLocaleString(),
    publishedAnnouncements: announcements?.filter(a => a.status === 'published').length.toLocaleString() || '0',
    pendingFeedback: feedback?.filter(f => f.status === 'pending').length.toLocaleString() || '0',
    totalTrades: allTrades.length.toLocaleString(),
    recentLogins: recentLogins.toLocaleString(),
  };

  const handleRefresh = () => {
    fetchData();
  };

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button variant="outline" onClick={handleRefresh} disabled={isLoading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh Data
        </Button>
      </div>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        <StatCard
          title="Total Users"
          value={stats.totalUsers}
          icon={<Users className="h-4 w-4 text-muted-foreground" />}
          description="+20.1% from last month"
        />
        <StatCard
          title="Free Users"
          value={freeUsers.toLocaleString()}
          icon={<Users className="h-4 w-4 text-muted-foreground" />}
          description={`${totalUsersCount > 0 ? ((freeUsers / totalUsersCount) * 100).toFixed(1) : 0}% of total users`}
        />
        <StatCard
          title="Pro Users"
          value={proUsers.toLocaleString()}
          icon={<UserCheck className="h-4 w-4 text-muted-foreground" />}
          description={`${totalUsersCount > 0 ? ((proUsers / totalUsersCount) * 100).toFixed(1) : 0}% of total users`}
        />
        <StatCard
          title="Premium Users"
          value={premiumUsers.toLocaleString()}
          icon={<Crown className="h-4 w-4 text-muted-foreground" />}
          description={`${totalUsersCount > 0 ? ((premiumUsers / totalUsersCount) * 100).toFixed(1) : 0}% of total users`}
        />
        <StatCard
          title="Total Trades Logged"
          value={stats.totalTrades}
          icon={<BarChart2 className="h-4 w-4 text-muted-foreground" />}
          description="All user trades"
        />
        <StatCard
          title="Platform Win-Rate"
          value={platformWinRate}
          icon={<CheckCircle className="h-4 w-4 text-muted-foreground" />}
          description="Average across all trades"
        />
        <StatCard
          title="Published Announcements"
          value={stats.publishedAnnouncements}
          icon={<Megaphone className="h-4 w-4 text-muted-foreground" />}
          description="Active announcements"
        />
        <StatCard
          title="Pending Feedback"
          value={stats.pendingFeedback}
          icon={<MessageSquare className="h-4 w-4 text-muted-foreground" />}
          description="Awaiting review"
        />
        <StatCard
          title="Recent Logins (24h)"
          value={stats.recentLogins}
          icon={<Clock className="h-4 w-4 text-muted-foreground" />}
          description="Active users in last 24h"
        />
      </div>

      <div className="mt-8">
        <NewUsersChart users={users || []} isLoading={isLoading} />
      </div>

      <Tabs defaultValue="users" className="mt-8">
        <div className="overflow-x-auto pb-1">
          <TabsList>
            <TabsTrigger value="users">User Management</TabsTrigger>
            <TabsTrigger value="announcements">Announcements</TabsTrigger>
            <TabsTrigger value="feedback">Support & Feedback</TabsTrigger>
            <TabsTrigger value="analytics">Usage Analytics</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="users" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>User Management</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center items-center h-64">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : (
                <UserTable users={users || []} onActionComplete={fetchData} />
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="announcements" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Create Announcement</CardTitle>
            </CardHeader>
            <CardContent>
              <CreateAnnouncementForm onAnnouncementCreated={fetchData} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="feedback" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Feedback Management</CardTitle>
            </CardHeader>
            <CardContent>
              <FeedbackManagement feedback={feedback || []} isLoading={loading} onStatusChange={fetchData} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="analytics" className="mt-4">
          <FeatureUsageAnalytics
            usageData={featureUsage || []}
            users={users || []}
            isLoading={loading}
            onRefresh={fetchData}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
