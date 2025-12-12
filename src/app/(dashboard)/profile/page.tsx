
'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { updateUserProfile, getUserProfileDocRef, updateUserProfileAvatar } from '@/lib/firebase/trading-service';
import { UserProfile } from '@/lib/types';
import { ReloadIcon } from '@radix-ui/react-icons';
import { AlertCircle, BrainCircuitIcon, CreditCard, Lock as LockIcon, Unlock as UnlockIcon, ZoomIn, Bug, LogOut, Shield } from 'lucide-react';
import Image from 'next/image';
import AvatarSelectionDialog from '@/components/avatar-selection-dialog'; // Import the dialog
import { cn } from '@/lib/utils';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { useRouter } from 'next/navigation';
import { Separator } from '@/components/ui/separator';
import { StatefulButton } from '@/components/ui/stateful-button';
import Link from 'next/link';
import { Slider } from '@/components/ui/slider';
import { useUserDataStore } from '@/store/useUserDataStore';
import { useIsMobile } from '@/hooks/use-mobile';
import { logout } from '@/lib/firebase/auth-service';


interface ProfileFormData {
  fullName: string;
  accountBalance: string;
  currency: string;
  tradeAlerts: boolean;
  weeklySummary: boolean;
  aiInsights: boolean;
  fontSize: number;
}

export default function Profile() {
  const { user, firestore, auth } = useFirebase();
  const { toast } = useToast();
  const router = useRouter();
  const [buttonState, setButtonState] = useState<'idle' | 'loading' | 'success'>('idle');
  const [isAvatarDialogOpen, setIsAvatarDialogOpen] = useState(false);
  const [isTradingSettingsLocked, setIsTradingSettingsLocked] = useState(true);
  const [isAccessibilityLocked, setIsAccessibilityLocked] = useState(true);
  const { profile, isLoading: loading } = useUserDataStore();
  const isMobile = useIsMobile();
  const isAdmin = user?.uid === process.env.NEXT_PUBLIC_ADMIN_UID;
  
  const [formData, setFormData] = useState<ProfileFormData>({
    fullName: '',
    accountBalance: '',
    currency: '',
    tradeAlerts: true,
    weeklySummary: true,
    aiInsights: false,
    fontSize: 16,
  });

  const needsSetup = !profile?.currency || !profile?.accountBalance;

  useEffect(() => {
    if (profile) {
      const defaultFontSize = isMobile ? 12 : 16;
      setFormData({
        fullName: profile.fullName || user?.displayName || '',
        accountBalance: profile.accountBalance?.toString() || '',
        currency: profile.currency || '',
        tradeAlerts: profile.preferences?.tradeAlerts ?? true,
        weeklySummary: profile.preferences?.weeklySummary ?? true,
        aiInsights: profile.preferences?.aiInsights ?? false,
        fontSize: profile.preferences?.fontSize ?? defaultFontSize,
      });
      setIsTradingSettingsLocked(!needsSetup);
    } else if (user) {
      setFormData(prev => ({ ...prev, fullName: user.displayName || '' }));
      setIsTradingSettingsLocked(false);
    }
  }, [profile, user, needsSetup, isMobile]);

  const handleInputChange = (field: keyof ProfileFormData, value: string | boolean | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
     if (field === 'fontSize') {
        document.documentElement.style.fontSize = `${value}px`;
    }
  };

  const handleSaveProfile = async () => {
    if (!firestore || !user || !user.uid) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Unable to save profile. Please refresh the page and try again."
      });
      return;
    }
    
    if (!formData.accountBalance || !formData.currency) {
        toast({
            variant: "destructive",
            title: "Missing Information",
            description: "Please provide both an account balance and a currency."
        });
        return;
    }

    // Validate account balance
    const balance = parseFloat(formData.accountBalance);
    if (isNaN(balance) || balance < 0) {
      toast({
        variant: "destructive",
        title: "Invalid Balance",
        description: "Please enter a valid positive number for account balance."
      });
      return;
    }

    // Validate fontSize if provided
    if (formData.fontSize !== undefined) {
      const fontSize = Number(formData.fontSize);
      if (isNaN(fontSize) || fontSize < 8 || fontSize > 24) {
        toast({
          variant: "destructive",
          title: "Invalid Font Size",
          description: "Font size must be between 8 and 24 pixels."
        });
        return;
      }
    }
    
    setButtonState('loading');

    const profileData: Partial<UserProfile> = {
      accountBalance: balance,
      currency: formData.currency,
      preferences: {
        ...(profile?.preferences || {}),
        tradeAlerts: formData.tradeAlerts,
        weeklySummary: formData.weeklySummary,
        aiInsights: formData.aiInsights,
        fontSize: formData.fontSize,
      },
    };
    
    if (formData.fullName && formData.fullName.trim()) {
      profileData.displayName = formData.fullName.trim();
    }

    try {
        await updateUserProfile(firestore, user.uid, profileData);
        toast({ title: 'Success', description: 'Profile updated successfully!' });
        setButtonState('success');
        setIsTradingSettingsLocked(true);
        setIsAccessibilityLocked(true);
        if (needsSetup) {
          router.push('/');
        }
    } catch (error: any) {
        console.error('Error saving profile', error);
        const errorMessage = error?.message || 'Failed to update profile. Please try again.';
        toast({ 
          title: 'Error', 
          description: errorMessage, 
          variant: 'destructive'
        });
        setButtonState('idle');
    } finally {
        setTimeout(() => {
            if (buttonState !== 'idle') {
                setButtonState('idle');
            }
        }, 2000);
    }
  };

  const handleAvatarUpdate = async (newAvatarUrl: string) => {
    if (!firestore || !user) return;
    try {
        await updateUserProfileAvatar(firestore, user.uid, newAvatarUrl);
        toast({ title: 'Avatar Updated', description: 'Your new avatar has been saved.' });
        setIsAvatarDialogOpen(false);
    } catch (error) {
        console.error('Error updating avatar:', error);
        toast({ variant: 'destructive', title: 'Update Failed', description: 'Could not update your avatar.' });
    }
  };

  const handleLogout = async () => {
    if (!auth) return;
    await logout(auth);
    router.push('/auth');
    toast({ title: 'Logged Out', description: 'You have been successfully logged out.' });
  };


  const aiFeatures = [
      { name: "AI Insights", description: "In-depth analysis of your trading journal." },
      { name: "AI Trade Importer", description: "Extract trades from screenshots." },
      { name: "AI Trade Autofill", description: "Pre-populate trade details." },
      { name: "AI Diagram Generation", description: "Create trading rule diagrams from text." },
  ];

  const userPlan = 'premium'; // All users have premium access
  const dailyCreditLimit = Infinity;
  const creditsUsed = 0;

  if (loading) {
    return (
        <div className="flex justify-center items-center h-64">
          <ReloadIcon className="h-8 w-8 animate-spin text-primary" />
        </div>
    );
  }
  
  const zoomPercentage = Math.round((formData.fontSize / 16) * 100);

  return (
      <div className="space-y-8">
        {needsSetup && (
            <Card className="mb-6 bg-primary/10 border-primary/20">
              <CardHeader className="flex flex-row items-center gap-4">
                <AlertCircle className="h-6 w-6 text-primary" />
                <div>
                  <CardTitle className="text-primary">Let's Get Started!</CardTitle>
                  <CardDescription className="text-primary/80">Set your starting account balance and currency to unlock the app.</CardDescription>
                </div>
              </CardHeader>
            </Card>
        )}
        <section className={cn("bg-card p-6 rounded-lg shadow-sm", isMobile && "border")}>
          <h3 className="text-xl font-semibold mb-6 text-foreground">Personal Information</h3>
          <div className="flex items-center space-x-6 mb-6">
            <div className="w-24 h-24 rounded-full relative">
              <Image
                alt="User avatar"
                className="rounded-full object-cover"
                src={profile?.photoURL || user?.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user?.uid}`}
                fill
              />
            </div>
            <div>
              <Button onClick={() => setIsAvatarDialogOpen(true)}>Change Avatar</Button>
              <p className="text-xs text-muted-foreground mt-2">JPG, GIF or PNG. 1MB max.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="full-name">Full Name</Label>
              <Input
                id="full-name"
                placeholder="John Doe"
                type="text"
                value={formData.fullName}
                onChange={e => handleInputChange('fullName', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="email">Email Address</Label>
              <Input id="email" placeholder="you@example.com" type="email" value={user?.email || ''} disabled />
            </div>
          </div>
        </section>

        <section className="bg-card p-6 rounded-lg shadow-sm">
            <h3 className="text-xl font-semibold mb-6 text-foreground">Subscription Plan</h3>
            <Card>
                <CardContent className="p-6 flex items-center justify-between">
                    <div>
                        <p className="text-sm text-muted-foreground">Your Current Plan</p>
                        <p className="text-2xl font-bold capitalize">{userPlan}</p>
                    </div>
                    {/* Hide View Plans button since all features are enabled */}
                    {/* <Button asChild variant="outline">
                        <Link href="/pricing">
                            <CreditCard className="mr-2 h-4 w-4" />
                            View Plans
                        </Link>
                    </Button> */}
                </CardContent>
            </Card>
        </section>

        <section className="bg-card p-6 rounded-lg shadow-sm">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-semibold text-foreground">Accessibility</h3>
                 <Button variant="ghost" size="icon" onClick={() => setIsAccessibilityLocked(!isAccessibilityLocked)}>
                    {isAccessibilityLocked ? <LockIcon className="h-5 w-5" /> : <UnlockIcon className="h-5 w-5" />}
                </Button>
            </div>
            <div className={cn(isAccessibilityLocked && "opacity-50 pointer-events-none")}>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base"><ZoomIn className="h-5 w-5"/> Default Zoom</CardTitle>
                        <CardDescription>Make text and images larger or smaller for all sites that you visit.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center gap-4">
                            <span className="text-2xl font-bold">-</span>
                            <Slider
                              value={[formData.fontSize]}
                              onValueChange={(value) => handleInputChange('fontSize', value[0])}
                              min={8}
                              max={20}
                              step={1}
                              disabled={isAccessibilityLocked}
                            />
                            <span className="text-2xl font-bold">+</span>
                        </div>
                        <p className="text-center text-sm text-muted-foreground mt-2">{zoomPercentage}%</p>
                    </CardContent>
                </Card>
            </div>
            {isAccessibilityLocked && <p className="text-xs text-muted-foreground mt-4">Click the lock icon to make changes to accessibility settings.</p>}
        </section>


        <section className={cn("bg-card p-6 rounded-lg shadow-sm", isMobile && "border")}>
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-semibold text-foreground">Trading Settings</h3>
                {!needsSetup && (
                  <Button variant="ghost" size="icon" onClick={() => setIsTradingSettingsLocked(!isTradingSettingsLocked)}>
                      {isTradingSettingsLocked ? <LockIcon className="h-5 w-5" /> : <UnlockIcon className="h-5 w-5" />}
                  </Button>
                )}
            </div>
            <div className={cn("grid grid-cols-1 md:grid-cols-2 gap-6", isTradingSettingsLocked && "opacity-50 pointer-events-none")}>
                 <div>
                    <Label htmlFor="account-balance">Account Balance *</Label>
                    <Input
                        id="account-balance"
                        placeholder="10000"
                        type="number"
                        value={formData.accountBalance}
                        onChange={(e) => handleInputChange('accountBalance', e.target.value)}
                        disabled={isTradingSettingsLocked}
                    />
                </div>
                <div>
                    <Label htmlFor="currency">Currency *</Label>
                    <Select 
                        value={formData.currency} 
                        onValueChange={(value) => handleInputChange('currency', value)}
                        disabled={isTradingSettingsLocked}
                    >
                        <SelectTrigger id="currency"><SelectValue placeholder="Select currency" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="USD">USD ($)</SelectItem>
                            <SelectItem value="ZAR">ZAR (R)</SelectItem>
                            <SelectItem value="EUR">EUR (€)</SelectItem>
                            <SelectItem value="GBP">GBP (£)</SelectItem>
                            <SelectItem value="JPY">JPY (¥)</SelectItem>
                            <SelectItem value="AUD">AUD (A$)</SelectItem>
                            <SelectItem value="CAD">CAD (C$)</SelectItem>
                            <SelectItem value="CHF">CHF (Fr)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
             {isTradingSettingsLocked && !needsSetup && <p className="text-xs text-muted-foreground mt-4">Click the lock icon to make changes to your trading settings.</p>}
        </section>

        <section className="bg-card p-6 rounded-lg shadow-sm">
            <h3 className="text-xl font-semibold mb-6 text-foreground">AI Usage</h3>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><BrainCircuitIcon className="h-5 w-5"/> Daily AI Credits</CardTitle>
                    <CardDescription>You have a daily limit for using AI-powered features to ensure fair usage.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-around gap-4 text-center p-4 bg-muted/50 rounded-lg">
                        <div className="flex flex-col items-center">
                            <span className="text-3xl font-bold text-primary">{dailyCreditLimit === Infinity ? '∞' : creditsUsed}</span>
                            <span className="text-sm text-muted-foreground">Used Today</span>
                        </div>
                        <div className="text-3xl font-light text-muted-foreground">/</div>
                        <div className="flex flex-col items-center">
                            <span className="text-3xl font-bold">{dailyCreditLimit === Infinity ? 'Unlimited' : dailyCreditLimit}</span>
                            <span className="text-sm text-muted-foreground">Daily Limit</span>
                        </div>
                    </div>
                    <Separator className="my-6"/>
                    <h4 className="font-semibold text-center mb-4">Features using AI Credits:</h4>
                    <div className="grid grid-cols-2 gap-4 text-center">
                       {aiFeatures.map(feature => (
                           <div key={feature.name} className="p-3 bg-background rounded-md border">
                               <p className="text-sm font-medium">{feature.name}</p>
                           </div>
                       ))}
                    </div>
                </CardContent>
            </Card>
        </section>

        <section className={cn("bg-card p-6 rounded-lg shadow-sm", isMobile && "border")}>
            <h3 className="text-xl font-semibold mb-6 text-foreground">Notification Preferences</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                  <div>
                      <p className="font-medium">Trade Alerts</p>
                      <p className="text-sm text-muted-foreground">Receive alerts for important trade events.</p>
                  </div>
                  <Switch checked={formData.tradeAlerts} onCheckedChange={(checked) => handleInputChange('tradeAlerts', checked)} />
              </div>
              <div className="flex items-center justify-between">
                  <div>
                      <p className="font-medium">Weekly Summary</p>
                      <p className="text-sm text-muted-foreground">Get a weekly report of your trading performance.</p>
                  </div>
                  <Switch checked={formData.weeklySummary} onCheckedChange={(checked) => handleInputChange('weeklySummary', checked)} />
              </div>
              <div className="flex items-center justify-between">
                  <div>
                      <p className="font-medium">AI Insights</p>
                      <p className="text-sm text-muted-foreground">Notifications for new AI-powered insights.</p>
                  </div>
                  <Switch checked={formData.aiInsights} onCheckedChange={(checked) => handleInputChange('aiInsights', checked)} />
              </div>
            </div>
        </section>
        
        {isAdmin && (
            <section>
                <Button variant="outline" className="w-full" asChild>
                    <Link href="/admin">
                        <Shield className="mr-2 h-4 w-4" />
                        Admin Portal
                    </Link>
                </Button>
            </section>
        )}

        {isMobile && (
            <section>
                <Button variant="destructive" className="w-full" asChild>
                    <Link href="/report-bug">
                        <Bug className="mr-2 h-4 w-4" />
                        Report a Bug or Suggest a Feature
                    </Link>
                </Button>
            </section>
        )}

        <div className="flex flex-col sm:flex-row justify-end items-center gap-4 mt-8">
            <StatefulButton onClick={handleSaveProfile} buttonState={buttonState}>
                Save All Changes
            </StatefulButton>
            <Button variant="outline" onClick={handleLogout} className="w-full sm:w-auto">
                <LogOut className="mr-2 h-4 w-4" />
                Log Out
            </Button>
        </div>

        <AvatarSelectionDialog
          isOpen={isAvatarDialogOpen}
          onClose={() => setIsAvatarDialogOpen(false)}
          onAvatarSelected={handleAvatarUpdate}
          currentAvatar={profile?.photoURL || user?.photoURL || ''}
          profile={profile}
        />
      </div>
  );
}
