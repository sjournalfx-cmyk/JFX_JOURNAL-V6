
"use client"

import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { useToast } from "@/hooks/use-toast";
import { useRouter, useSearchParams } from "next/navigation";
import { useSupabase } from "@/lib/supabase/provider";
import { updateUserPlan } from "@/lib/storage/admin-storage-service";
import { Loader2 } from "lucide-react";
import React from "react";


export function CheckoutForm() {
    const { toast } = useToast();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { user } = useSupabase();

    const plan = searchParams.get('plan')?.toLowerCase() || 'pro';
    const isYearly = searchParams.get('yearly') === 'true';

    const PAYPAL_CLIENT_ID = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;

    const planPrices: { [key: string]: { monthly: string; yearly: string } } = {
        pro: { monthly: '5.28', yearly: '52.80' },
        premium: { monthly: '13.20', yearly: '132.00' },
    };

    const amount = (isYearly ? planPrices[plan]?.yearly : planPrices[plan]?.monthly) || '0.01';

    if (!PAYPAL_CLIENT_ID) {
        return (
            <div className="flex flex-col items-center justify-center text-center text-destructive p-4 border border-destructive/50 bg-destructive/10 rounded-md">
                <p className="font-semibold">PayPal Client ID is not configured.</p>
                <p className="text-sm">Please set up your environment variables.</p>
            </div>
        );
    }
    if (!user) {
        return (
            <div className="flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    return (
        <div className="w-full">
            <PayPalScriptProvider options={{ clientId: PAYPAL_CLIENT_ID, currency: "USD", intent: "subscription" }}>
                <PayPalButtons
                    style={{ layout: "vertical", label: "subscribe" }}
                    createSubscription={(data, actions) => {
                        return actions.subscription.create({
                            'plan_id': isYearly ? (plan === 'pro' ? 'P-5PY83955J53406240MA56WRA' : 'P-4M025938D4682054DMA562HI') : (plan === 'pro' ? 'P-72879509R8610852DMA56U6I' : 'P-4H129931RE968253BMA56ZQA')
                        });
                    }}
                    onApprove={async (data, actions) => {
                        toast({
                            title: "Payment Successful!",
                            description: "Your subscription has been activated.",
                        });
                        try {
                            await updateUserPlan(user.id, plan as 'pro' | 'premium');
                            router.push('/?subscription=success');
                        } catch (error) {
                            toast({
                                variant: "destructive",
                                title: "Update Failed",
                                description: "Your payment was successful, but we failed to update your plan. Please contact support."
                            })
                        }
                    }}
                    onError={(err) => {
                        toast({
                            variant: "destructive",
                            title: "Payment Error",
                            description: "An error occurred during the payment process. Please try again.",
                        });
                    }}
                />
            </PayPalScriptProvider>
        </div>
    )
}
