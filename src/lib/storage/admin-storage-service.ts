
import { supabase } from '@/lib/supabase/client';
import { UserProfile, Trade, Announcement, Feedback, FeatureUsage } from '@/lib/types';

export const getAllUsers = async (): Promise<UserProfile[]> => {
    const { data, error } = await supabase
        .from('profiles')
        .select('*');

    if (error) {
        console.error('Error fetching all users:', error);
        return [];
    }
    return data as UserProfile[];
};

export const getAnnouncements = async (): Promise<Announcement[]> => {
    const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .order('createdAt', { ascending: false });

    if (error) {
        console.error('Error fetching announcements:', error);
        return [];
    }
    return data as Announcement[];
};

export const getFeedback = async (): Promise<Feedback[]> => {
    const { data, error } = await supabase
        .from('feedback')
        .select('*')
        .order('createdAt', { ascending: false });

    if (error) {
        console.error('Error fetching feedback:', error);
        return [];
    }
    return data as Feedback[];
};

export const getAllTrades = async (): Promise<Trade[]> => {
    const { data, error } = await supabase
        .from('trades')
        .select('*');

    if (error) {
        console.error('Error fetching all trades:', error);
        return [];
    }
    return data as Trade[];
};

export const getFeatureUsage = async (): Promise<FeatureUsage[]> => {
    const { data, error } = await supabase
        .from('feature_usage')
        .select('*')
        .order('timestamp', { ascending: false });

    if (error) {
        console.error('Error fetching feature usage:', error);
        return [];
    }
    return data as FeatureUsage[];
};

export const updateUserPlan = async (userId: string, plan: 'free' | 'pro' | 'premium'): Promise<void> => {
    const { error } = await supabase
        .from('profiles')
        .update({ plan })
        .eq('uid', userId);

    if (error) throw error;
};

export const createFeedback = async (feedbackData: Omit<Feedback, 'id' | 'createdAt'>): Promise<void> => {
    const { error } = await supabase
        .from('feedback')
        .insert([{ ...feedbackData, createdAt: new Date().toISOString() }]);

    if (error) throw error;
};

export const createAnnouncement = async (announcementData: Omit<Announcement, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> => {
    const { error } = await supabase
        .from('announcements')
        .insert([{
            ...announcementData,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        }]);

    if (error) throw error;
};

export const deleteUser = async (userId: string): Promise<void> => {
    const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('uid', userId);

    if (error) throw error;
};

export const updateFeedback = async (feedbackId: string, feedbackData: Partial<Feedback>): Promise<void> => {
    const { error } = await supabase
        .from('feedback')
        .update(feedbackData)
        .eq('id', feedbackId);

    if (error) throw error;
};

export const deleteFeedback = async (feedbackId: string): Promise<void> => {
    const { error } = await supabase
        .from('feedback')
        .delete()
        .eq('id', feedbackId);

    if (error) throw error;
};
export const createAnnouncementAndNotifyUsers = async (announcementData: Omit<Announcement, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> => {
    // 1. Create the announcement
    const { data: announcement, error: announcementError } = await supabase
        .from('announcements')
        .insert([{
            ...announcementData,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        }])
        .select()
        .single();

    if (announcementError) throw announcementError;

    // 2. If published, notify all users
    if (announcementData.status === 'published') {
        const users = await getAllUsers();
        if (users.length > 0) {
            const notifications = users.map(user => ({
                userId: user.uid,
                type: 'info',
                title: 'New Announcement',
                message: announcementData.title,
                read: false,
                createdAt: new Date().toISOString()
            }));

            const { error: notificationError } = await supabase
                .from('notifications')
                .insert(notifications);

            if (notificationError) {
                console.error('Error creating notifications:', notificationError);
                // We don't throw here to avoid failing the whole operation if notifications fail
            }
        }
    }
};
