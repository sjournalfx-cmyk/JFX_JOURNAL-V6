
import { supabase } from '@/lib/supabase/client';

export const logFeatureUsage = async (userId: string, feature: string): Promise<void> => {
    if (!userId) return;

    try {
        const { error } = await supabase
            .from('feature_usage')
            .insert([
                {
                    userId,
                    feature,
                    timestamp: new Date().toISOString(),
                },
            ]);

        if (error) {
            console.error('Error logging feature usage:', error);
        }
    } catch (error) {
        console.error('Error logging feature usage:', error);
    }
};
