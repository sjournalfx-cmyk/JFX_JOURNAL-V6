
import { supabase } from './client';
import { UserProfile } from '@/lib/types';

const isMobileDevice = () => {
    if (typeof window === 'undefined') return false;
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
};

export const signUpWithEmail = async (email: string, password: string, displayName: string) => {
    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                full_name: displayName,
            }
        }
    });

    if (error) throw error;
    if (!data.user) throw new Error('Signup failed');

    const isMobile = isMobileDevice();

    // Create profile in Supabase
    const { error: profileError } = await supabase
        .from('profiles')
        .insert([{
            uid: data.user.id,
            email: email,
            full_name: displayName,
            avatar_url: `https://api.dicebear.com/7.x/bottts/svg?seed=${data.user.id}`,
            plan: 'premium',
            currency: 'USD',
            account_balance: 0,
        }]);

    if (profileError) {
        console.error('Error creating profile:', profileError);
        // We don't necessarily want to fail signup if profile creation fails, 
        // but it's good to know.
    }

    return { user: data.user, isNewUser: true };
};

export const signInWithEmail = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });

    if (error) throw error;
    if (!data.user) throw new Error('Login failed');

    // Update last login or similar if needed
    await supabase
        .from('profiles')
        .update({ updated_at: new Date().toISOString() })
        .eq('uid', data.user.id);

    return data.user;
};

export const signInWithGoogle = async () => {
    const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
            redirectTo: window.location.origin,
        }
    });

    if (error) throw error;
    return data;
};

export const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
};
