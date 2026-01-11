import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { Seo } from '@/components/Seo';

export default function Auth() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const isSignupRoute = location.pathname === '/signup';
  const [isSignUp, setIsSignUp] = useState(
    isSignupRoute || searchParams.get('mode') === 'signup'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const { signIn, signUp, user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (user) navigate('/');
  }, [user, navigate]);

  useEffect(() => {
    setIsSignUp(isSignupRoute || searchParams.get('mode') === 'signup');
  }, [isSignupRoute, searchParams]);

  const siteUrl = import.meta.env.VITE_SITE_URL?.trim();
  const origin = siteUrl || (typeof window !== 'undefined' ? window.location.origin : 'https://landamalta.com');
  const canonicalUrl = isSignUp ? `${origin}/signup` : `${origin}/login`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isSignUp) {
        if (!fullName.trim()) {
          toast({ title: 'Please enter your full name', variant: 'destructive' });
          setLoading(false);
          return;
        }
        if (!acceptedTerms) {
          toast({ title: 'Please accept the Terms of Service and Privacy Policy', variant: 'destructive' });
          setLoading(false);
          return;
        }
        const { error } = await signUp(email, password, fullName);
        if (error) throw error;
        toast({ title: 'Account created!', description: 'Welcome to Landa.' });
      } else {
        const { error } = await signIn(email, password);
        if (error) throw error;
        toast({ title: 'Welcome back!' });
      }
      navigate('/');
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      <Seo
        title={isSignUp ? 'Sign Up | Landa' : 'Login | Landa'}
        description={
          isSignUp
            ? 'Create a free Landa account to post ads and message flatmates in Malta.'
            : 'Log in to your Landa account to message, post ads, and manage listings.'
        }
        canonicalUrl={canonicalUrl}
      />
      {/* Left panel - Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8">
            <ArrowLeft className="w-4 h-4" />
            Back to home
          </Link>

          <div className="flex items-center gap-2 mb-8">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-xl">L</span>
            </div>
            <span className="text-2xl font-bold">Landa</span>
          </div>

          <h1 className="text-3xl font-bold mb-2">
            {isSignUp ? 'Join the Community' : 'Welcome Back'}
          </h1>
          <p className="text-muted-foreground mb-8">
            {isSignUp 
              ? 'Create a free account to post ads and message other users. Takes under a minute.' 
              : 'Sign in to your Landa account'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Your real name (visible to others)"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="landa-input"
                  required
                />
                <p className="text-xs text-muted-foreground">Your name will be visible on your listings</p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="landa-input"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="landa-input pr-10"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {isSignUp && (
              <div className="flex items-start gap-3 pt-2">
                <Checkbox
                  id="terms"
                  checked={acceptedTerms}
                  onCheckedChange={(checked) => setAcceptedTerms(checked === true)}
                  className="mt-0.5"
                />
                <Label htmlFor="terms" className="text-sm text-muted-foreground font-normal leading-relaxed cursor-pointer">
                  I agree to the{' '}
                  <Link to="/terms" className="text-primary hover:underline" target="_blank">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="text-primary hover:underline" target="_blank">
                    Privacy Policy
                  </Link>
                </Label>
              </div>
            )}

            <Button type="submit" className="landa-btn-primary w-full" disabled={loading}>
              {loading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Sign In'}
            </Button>
          </form>

          <p className="text-center mt-6 text-muted-foreground">
            {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              onClick={() => navigate(isSignUp ? '/login' : '/signup')}
              className="text-primary font-medium hover:underline"
            >
              {isSignUp ? 'Sign in' : 'Sign up'}
            </button>
          </p>
        </div>
      </div>

      {/* Right panel - Visual */}
      <div className="hidden lg:flex flex-1 items-center justify-center p-8" style={{ background: 'var(--gradient-hero)' }}>
        <div className="text-center text-primary-foreground max-w-md">
          <h2 className="text-4xl font-bold mb-4">
            {isSignUp ? 'Connect directly with flatmates' : 'Your next flatmate is waiting'}
          </h2>
          <p className="text-lg opacity-90 mb-6">
            {isSignUp 
              ? 'Landa is the easiest way to find flatmates in Malta. Post ads, browse listings, and message directly.'
              : 'Pick up where you left off — check your messages, refresh your ads, and find your match.'
            }
          </p>
          {isSignUp && (
            <div className="text-sm opacity-80 space-y-2">
              <p>✓ Free to post ads</p>
              <p>✓ Direct messaging</p>
              <p>✓ Community moderated</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
