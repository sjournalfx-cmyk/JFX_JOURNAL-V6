'use client';

import React from 'react';
import AdminDashboard from '@/components/admin/AdminDashboard';
import ClientPortalShell from '@/components/admin/ClientPortalShell';
import { useSupabase } from '@/lib/supabase/provider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ShieldAlert, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

function AccessDenied() {
  return (
    <div className="flex items-center justify-center h-full">
      <Card className="w-full max-w-md bg-destructive/10 border-destructive/30">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-3 text-destructive">
            <ShieldAlert className="h-8 w-8" />
            Access Denied
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-destructive/90">
            You do not have permission to view this page. This area is restricted to administrators only.
          </p>
          <Button asChild className="w-full mt-4">
            <Link href="/">Go to Dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center h-full">
      <Loader2 className="h-12 w-12 animate-spin text-primary" />
    </div>
  );
}

export default function AdminPage() {
  const { user, isLoading } = useSupabase();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  const isAdmin = true;

  if (!isAdmin) {
    return <AccessDenied />;
  }

  return (
    <ClientPortalShell>
      <AdminDashboard />
    </ClientPortalShell>
  );
}
