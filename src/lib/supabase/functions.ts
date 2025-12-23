
import { supabase } from './client';

/**
 * Checks if a user has remaining AI credits for the day and decrements if they do.
 * In the Supabase implementation, we track this via the feature_usage table.
 * 
 * @param userId The ID of the user to check
 * @param feature The feature being used (optional)
 * @returns Promise<boolean> True if the user has credits and usage was logged, false otherwise
 */
export async function checkAndDecrementCredit(userId: string, feature: string = 'ai_feature'): Promise<boolean> {
    if (!userId) return false;

    // Get user's plan
    const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('plan')
        .eq('uid', userId)
        .single();

    if (profileError || !profile) {
        console.error('Error fetching user profile for credit check:', profileError);
        return false;
    }

    // Premium users have unlimited credits (or a very high limit)
    if (profile.plan === 'premium') {
        await logFeatureUsage(userId, feature);
        return true;
    }

    // Define limits based on plan
    const limits: Record<string, number> = {
        'free': 5,
        'pro': 50,
        'premium': 1000
    };

    const limit = limits[profile.plan || 'free'] || 5;

    // Count usage today
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { count, error: countError } = await supabase
        .from('feature_usage')
        .select('*', { count: 'exact', head: true })
        .eq('userId', userId)
        .gte('timestamp', today.toISOString());

    if (countError) {
        console.error('Error counting feature usage:', countError);
        return false;
    }

    if ((count || 0) >= limit) {
        return false;
    }

    // Log usage
    await logFeatureUsage(userId, feature);
    return true;
}

async function logFeatureUsage(userId: string, feature: string) {
    const { error } = await supabase
        .from('feature_usage')
        .insert([{
            userId,
            feature,
            timestamp: new Date().toISOString()
        }]);

    if (error) {
        console.error('Error logging feature usage:', error);
    }
}
