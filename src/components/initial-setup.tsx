'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X, Wallet, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

interface InitialSetupProps {
  onComplete: (balance: number, currency: string, country: string, fullName: string) => void;
  onSkip?: () => void;
  isSubmitting?: boolean;
}

const CURRENCIES = [
  { value: 'USD', label: 'USD ($)', symbol: '$' },
  { value: 'EUR', label: 'EUR (€)', symbol: '€' },
  { value: 'GBP', label: 'GBP (£)', symbol: '£' },
  { value: 'JPY', label: 'JPY (¥)', symbol: '¥' },
  { value: 'AUD', label: 'AUD (A$)', symbol: 'A$' },
  { value: 'CAD', label: 'CAD (C$)', symbol: 'C$' },
  { value: 'CHF', label: 'CHF (Fr)', symbol: 'Fr' },
  { value: 'CNY', label: 'CNY (¥)', symbol: '¥' },
  { value: 'INR', label: 'INR (₹)', symbol: '₹' },
  { value: 'ZAR', label: 'ZAR (R)', symbol: 'R' },
];

export function InitialSetup({ onComplete, onSkip, isSubmitting = false }: InitialSetupProps) {
  const [balance, setBalance] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [fullName, setFullName] = useState('');
  const [errors, setErrors] = useState<{ balance?: string; currency?: string; fullName?: string }>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: typeof errors = {};

    if (!fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }

    if (!balance.trim()) {
      newErrors.balance = 'Account balance is required';
    } else {
      const balanceNum = parseFloat(balance);
      if (isNaN(balanceNum) || !isFinite(balanceNum) || balanceNum < 0) {
        newErrors.balance = 'Please enter a valid positive number';
      } else if (balanceNum > 1000000000) {
        newErrors.balance = 'Balance is too large. Please enter a realistic amount.';
      }
    }

    if (!currency) {
      newErrors.currency = 'Currency is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    onComplete(parseFloat(balance), currency, '', fullName.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <Card className={cn(
        "w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200",
        "border-2 border-primary/20"
      )}>
        <CardHeader className="relative pb-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Wallet className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-xl">Complete Your Setup</CardTitle>
                <CardDescription className="mt-1">
                  Set your initial balance and currency to get started
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="full-name" className="flex items-center gap-2">
                <span>Full Name</span>
                <span className="text-destructive">*</span>
              </Label>
              <Input
                id="full-name"
                placeholder="John Doe"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) setErrors(prev => ({ ...prev, fullName: undefined }));
                }}
                className={cn(errors.fullName && "border-destructive")}
                disabled={isSubmitting}
              />
              {errors.fullName && (
                <p className="text-sm text-destructive">{errors.fullName}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="account-balance" className="flex items-center gap-2">
                <Wallet className="h-4 w-4" />
                <span>Initial Account Balance</span>
                <span className="text-destructive">*</span>
              </Label>
              <Input
                id="account-balance"
                type="number"
                placeholder="10000"
                value={balance}
                onChange={(e) => {
                  setBalance(e.target.value);
                  if (errors.balance) setErrors(prev => ({ ...prev, balance: undefined }));
                }}
                className={cn(errors.balance && "border-destructive")}
                min="0"
                step="0.01"
                disabled={isSubmitting}
              />
              {errors.balance && (
                <p className="text-sm text-destructive">{errors.balance}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="currency" className="flex items-center gap-2">
                <Globe className="h-4 w-4" />
                <span>Currency</span>
                <span className="text-destructive">*</span>
              </Label>
              <Select
                value={currency}
                onValueChange={(value) => {
                  setCurrency(value);
                  if (errors.currency) setErrors(prev => ({ ...prev, currency: undefined }));
                }}
                disabled={isSubmitting}
              >
                <SelectTrigger id="currency" className={cn(errors.currency && "border-destructive")}>
                  <SelectValue placeholder="Select currency" />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((curr) => (
                    <SelectItem key={curr.value} value={curr.value}>
                      {curr.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.currency && (
                <p className="text-sm text-destructive">{errors.currency}</p>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              {onSkip && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onSkip}
                  disabled={isSubmitting}
                  className="flex-1"
                >
                  Do Later
                </Button>
              )}
              <Button
                type="submit"
                className={onSkip ? "flex-1" : "flex-1"}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                    Setting up...
                  </>
                ) : (
                  'Complete Setup'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
