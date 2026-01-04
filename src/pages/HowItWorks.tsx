import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { ArrowLeft, UserPlus, FileText, MessageSquare, RefreshCw, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

export default function HowItWorks() {
  const { user } = useAuth();

  const steps = [
    {
      icon: UserPlus,
      title: 'Create a Profile',
      description: 'Sign up with your email and real name. Your profile helps others know who they\'re messaging — building trust in the community.',
      tip: 'Add a short bio and your spoken languages to stand out.',
    },
    {
      icon: FileText,
      title: 'Post an Ad',
      description: 'Looking for a room? Offering one? Create a listing with your location, budget, and what you\'re looking for. Add photos to attract more responses.',
      tip: 'Be specific about your preferences — it helps find the right match.',
    },
    {
      icon: MessageSquare,
      title: 'Message Other Users',
      description: 'Found someone interesting? Send them a message directly through Landa. No phone numbers or emails needed until you\'re ready.',
      tip: 'Introduce yourself and mention what caught your eye about their listing.',
    },
    {
      icon: RefreshCw,
      title: 'Keep Your Ad Fresh',
      description: 'Ads expire after 15 days to keep listings current. We\'ll remind you before expiry — just click "Refresh" to extend your ad.',
      tip: 'Refreshing bumps your ad and shows you\'re still actively looking.',
    },
  ];

  return (
    <Layout>
      <div className="landa-container py-12">
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8">
          <ArrowLeft className="w-4 h-4" />
          Back to home
        </Link>

        <div className="max-w-3xl">
          <h1 className="text-4xl font-bold mb-2">How Landa Works</h1>
          <p className="text-xl text-muted-foreground mb-12">
            Find your next flatmate in Malta in four simple steps
          </p>

          <div className="space-y-12">
            {steps.map((step, index) => (
              <div key={index} className="flex gap-6">
                <div className="flex flex-col items-center">
                  <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-xl">
                    {index + 1}
                  </div>
                  {index < steps.length - 1 && (
                    <div className="w-0.5 h-full bg-border mt-4" />
                  )}
                </div>
                <div className="flex-1 pb-8">
                  <div className="flex items-center gap-3 mb-2">
                    <step.icon className="w-5 h-5 text-primary" />
                    <h2 className="text-2xl font-semibold">{step.title}</h2>
                  </div>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    {step.description}
                  </p>
                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                    <p className="text-sm">
                      <span className="font-medium text-primary">Tip:</span>{' '}
                      <span className="text-muted-foreground">{step.tip}</span>
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 bg-secondary/50 rounded-xl p-8 text-center">
            <h3 className="text-2xl font-bold mb-4">Ready to Get Started?</h3>
            <p className="text-muted-foreground mb-6">
              It takes less than a minute to create an account and post your first ad.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {user ? (
                <>
                  <Button asChild className="landa-btn-primary">
                    <Link to="/create">
                      Post an Ad
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/ads">Browse Listings</Link>
                  </Button>
                </>
              ) : (
                <>
                  <Button asChild className="landa-btn-primary">
                    <Link to="/auth?mode=signup">
                      Create Account
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/ads">Browse Listings</Link>
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="mt-12">
            <h3 className="text-xl font-semibold mb-4">Frequently Asked Questions</h3>
            <div className="space-y-6">
              <div>
                <h4 className="font-medium mb-2">Is Landa free to use?</h4>
                <p className="text-muted-foreground">
                  Yes! Creating an account, posting ads, and messaging other users is completely free.
                </p>
              </div>
              <div>
                <h4 className="font-medium mb-2">How long do ads stay active?</h4>
                <p className="text-muted-foreground">
                  Ads expire after 15 days. You'll receive email reminders before expiry, and you can refresh your ad at any time to extend it.
                </p>
              </div>
              <div>
                <h4 className="font-medium mb-2">Is my email address visible to others?</h4>
                <p className="text-muted-foreground">
                  No. Your email is private. Other users can only contact you through Landa's messaging system unless you choose to share your contact details.
                </p>
              </div>
              <div>
                <h4 className="font-medium mb-2">How do I report a suspicious listing?</h4>
                <p className="text-muted-foreground">
                  Every listing has a "Report" button. Click it to flag suspicious content for our moderation team. See our{' '}
                  <Link to="/safety" className="text-primary hover:underline">Safety Tips</Link> for more guidance.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
