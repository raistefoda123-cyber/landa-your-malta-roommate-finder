import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { ArrowLeft, Mail, MessageSquare, Shield, HelpCircle } from 'lucide-react';
import { Seo } from '@/components/Seo';

export default function Contact() {
  const contactFormUrl = import.meta.env.VITE_CONTACT_FORM_URL?.trim();

  return (
    <Layout>
      <Seo
        title="Contact Us | Landa"
        description="Get help with Landa. Use our contact form for questions, reports, or feedback."
      />
      <div className="landa-container py-12">
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8">
          <ArrowLeft className="w-4 h-4" />
          Back to home
        </Link>

        <div className="max-w-2xl">
          <h1 className="text-4xl font-bold mb-2">Contact Us</h1>
          <p className="text-xl text-muted-foreground mb-12">
            We're here to help. Get in touch with the Landa team.
          </p>

          <div className="bg-primary/5 border border-primary/20 rounded-xl p-8 mb-8">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Mail className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-semibold">Contact Us</h2>
                {contactFormUrl && (
                  <a
                    href={contactFormUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary text-lg hover:underline"
                  >
                    Open contact form
                  </a>
                )}
              </div>
            </div>
            <p className="text-muted-foreground">
              We usually respond within 24-48 hours.
            </p>
          </div>

          <div className="space-y-6">
            <h3 className="text-xl font-semibold">Common Reasons to Contact Us</h3>
            
            <div className="grid gap-4">
              <div className="flex gap-4 p-4 rounded-lg border border-border">
                <Shield className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium mb-1">Report a Safety Concern</h4>
                  <p className="text-sm text-muted-foreground">
                    Encountered suspicious behavior or a potential scam? Let us know immediately and we'll investigate.
                  </p>
                </div>
              </div>

              <div className="flex gap-4 p-4 rounded-lg border border-border">
                <MessageSquare className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium mb-1">Report an Ad or User</h4>
                  <p className="text-sm text-muted-foreground">
                    You can report listings directly using the "Report" button, but feel free to reach out via the contact form with additional details.
                  </p>
                </div>
              </div>

              <div className="flex gap-4 p-4 rounded-lg border border-border">
                <HelpCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium mb-1">General Questions</h4>
                  <p className="text-sm text-muted-foreground">
                    Have a question about how Landa works? Check our{' '}
                    <Link to="/how-it-works" className="text-primary hover:underline">How It Works</Link>{' '}
                    page first, or reach out if you need more help.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-border">
            <h3 className="font-semibold mb-4">Helpful Links</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/how-it-works" className="text-primary hover:underline">How It Works</Link>
              </li>
              <li>
                <Link to="/safety" className="text-primary hover:underline">Safety Tips</Link>
              </li>
              <li>
                <Link to="/terms" className="text-primary hover:underline">Terms of Service</Link>
              </li>
              <li>
                <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </Layout>
  );
}
