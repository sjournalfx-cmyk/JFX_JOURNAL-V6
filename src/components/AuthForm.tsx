
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { ReloadIcon, ExclamationTriangleIcon, FaceIcon } from '@radix-ui/react-icons';

import { signUpWithEmail, signInWithEmail, signInWithGoogle } from '@/lib/supabase/auth-service';
import { useSupabase } from '@/lib/supabase/provider';

type AuthView = 'login' | 'signup';

function FullScreenLoader() {
  return (
    <div className="fixed inset-0 bg-background z-50 flex items-center justify-center">
      <ReloadIcon className="h-12 w-12 animate-spin text-primary" />
    </div>
  );
}

export default function AuthForm() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useSupabase();
  const [view, setView] = useState<AuthView>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSignupFlow, setIsSignupFlow] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (user) {
      if (isSignupFlow) {
        router.push('/welcome/choose-plan');
      } else {
        router.push('/');
      }
    }
  }, [user, router, isSignupFlow]);

  const handleAuthAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (view === 'signup') {
        if (!username) {
          setError('Username is required.');
          setLoading(false);
          return;
        }
        await signUpWithEmail(email, password, username);
        toast({ title: 'Signup Successful', description: 'Welcome to JournalFX! Please choose a plan.' });
        setIsSignupFlow(true); // Set flag for redirect
      } else {
        await signInWithEmail(email, password);
        toast({ title: 'Login Successful', description: 'Welcome back!' });
      }
    } catch (err: any) {
      const message = err.message || 'Authentication failed. Please check your credentials.';
      setError(message);
      toast({ title: 'Error', description: message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
      // Supabase OAuth usually redirects, so we might not need to handle success here
    } catch (err: any) {
      const message = `Google sign-in failed: ${err.message}`;
      setError(message);
      toast({ title: 'Error', description: message, variant: 'destructive' });
      setLoading(false);
    }
  };


  if (authLoading || (user && !isSignupFlow)) {
    return <FullScreenLoader />;
  }

  return (
    <div className="font-headline bg-background text-foreground">
      <div className="flex items-center justify-center min-h-screen p-4">
        <div className="w-full max-w-md p-8 space-y-8 bg-card/50 dark:bg-card/70 backdrop-blur-lg rounded-2xl shadow-2xl border border-white/10">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-foreground">
              Journal<span className="text-primary">FX</span>
            </h1>
            <p className="mt-2 text-muted-foreground">
              {view === 'login' ? 'Welcome back! Please enter your details.' : 'Create an account to get started.'}
            </p>
          </div>
          <div className="flex border-b border-border">
            <button
              className={`w-1/2 py-4 text-center font-medium transition-colors ${view === 'login'
                ? 'text-primary border-b-2 border-primary'
                : 'text-muted-foreground hover:text-foreground'
                }`}
              onClick={() => { setView('login'); setError(null); }}
              id="login-tab"
            >
              Login
            </button>
            <button
              className={`w-1/2 py-4 text-center font-medium transition-colors ${view === 'signup'
                ? 'text-primary border-b-2 border-primary'
                : 'text-muted-foreground hover:text-foreground'
                }`}
              onClick={() => { setView('signup'); setError(null); }}
              id="signup-tab"
            >
              Sign Up
            </button>
          </div>
          {error && (
            <div className="bg-destructive/10 border border-destructive/50 text-destructive text-sm p-3 rounded-lg flex items-center">
              <ExclamationTriangleIcon className="h-4 w-4 mr-2" />
              <span>{error}</span>
            </div>
          )}
          <form className="space-y-6" onSubmit={handleAuthAction}>
            {view === 'signup' && (
              <div>
                <Label
                  className="block text-sm font-medium text-muted-foreground"
                  htmlFor="signup-username"
                >
                  Username
                </Label>
                <div className="mt-1">
                  <Input
                    autoComplete="username"
                    className="w-full px-3 py-2 bg-background border-border rounded-md shadow-sm placeholder-muted-foreground focus:outline-none focus:ring-primary focus:border-primary"
                    id="signup-username"
                    name="username"
                    placeholder="yourusername"
                    required
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
              </div>
            )}
            <div>
              <Label
                className="block text-sm font-medium text-muted-foreground"
                htmlFor="email"
              >
                Email address
              </Label>
              <div className="mt-1">
                <Input
                  autoComplete="email"
                  className="w-full px-3 py-2 bg-background border-border rounded-md shadow-sm placeholder-muted-foreground focus:outline-none focus:ring-primary focus:border-primary"
                  id="email"
                  name="email"
                  placeholder="you@example.com"
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label
                className="block text-sm font-medium text-muted-foreground"
                htmlFor="password"
              >
                Password
              </Label>
              <div className="mt-1">
                <Input
                  autoComplete={view === 'login' ? "current-password" : "new-password"}
                  className="w-full px-3 py-2 bg-background border-border rounded-md shadow-sm placeholder-muted-foreground focus:outline-none focus:ring-primary focus:border-primary"
                  id="password"
                  name="password"
                  placeholder="••••••••"
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>
            <div>
              <Button
                className="w-full"
                type="submit"
                disabled={loading}
              >
                {loading && <ReloadIcon className="mr-2 h-4 w-4 animate-spin" />}
                {view === 'login' ? 'Log In' : 'Sign Up'}
              </Button>
            </div>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-card text-muted-foreground">
                Or continue with
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1">
            <Button variant="outline" onClick={handleGoogleSignIn} disabled={loading}>
              <FaceIcon className="w-5 h-5 mr-2" />
              Sign in with Google
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
