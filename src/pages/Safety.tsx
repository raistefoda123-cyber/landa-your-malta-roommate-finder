import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { ArrowLeft, Shield, Eye, AlertTriangle, MessageSquare, MapPin, Clock } from 'lucide-react';
import { Seo } from '@/components/Seo';

export default function Safety() {
  const contactFormUrl = import.meta.env.VITE_CONTACT_FORM_URL?.trim();

  return (
    <Layout>
      <Seo
        title="Safety Tips | Landa"
        description="Stay safe while finding rooms and flatmates in Malta with Landa's safety tips."
      />
      <div className="landa-container py-12">
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8">
          <ArrowLeft className="w-4 h-4" />
          Back to home
        </Link>

        <div className="max-w-3xl">
          <div className="flex items-center gap-3 mb-2">
            <Shield className="w-8 h-8 text-primary" />
            <h1 className="text-4xl font-bold">Safety Tips</h1>
          </div>
          <p className="text-muted-foreground mb-8">Stay safe while finding your next flatmate in Malta</p>

          <div className="space-y-8">
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-6">
              <p className="text-lg font-medium text-foreground">
                Landa connects real people — but as with any platform, it's important to stay alert. Follow these guidelines to protect yourself.
              </p>
            </div>

            <section className="space-y-6">
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <MapPin className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2">Always Meet in Person</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Never commit to a room or flatmate without meeting them in person first. Visit the property, see the room, and get a feel for the living situation. If someone refuses to meet or show the property, that's a red flag.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2">Never Send Deposits Upfront</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Do not send money, deposits, or "holding fees" before viewing a property in person. Scammers often ask for money upfront and then disappear. A legitimate landlord or flatmate will understand your need to see the place first.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <MessageSquare className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2">Be Wary of Pressure to Move Off-Platform</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    If someone immediately asks you to move the conversation to WhatsApp, email, or another platform — especially before answering your questions — be cautious. Scammers often try to move quickly to avoid detection.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <Eye className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2">Verify Before You Trust</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Check profiles carefully. Users with complete profiles, a bio, and verified activity on the platform are generally more trustworthy. If a listing seems too good to be true (very low price, perfect location, no photos), proceed with caution.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <Clock className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2">Take Your Time</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Don't let anyone rush you into a decision. If someone pressures you to commit immediately or says "many people are interested," take a step back. Legitimate opportunities allow you time to think.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2">Report Suspicious Behavior</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    If you encounter a suspicious ad, message, or user, please report it using the "Report" button on the listing or profile. Our moderation team reviews all reports and takes action to keep the community safe.
                  </p>
                </div>
              </div>
            </section>

            <div className="bg-secondary/50 rounded-xl p-6 mt-8">
              <h3 className="font-semibold mb-2">Remember</h3>
              <p className="text-muted-foreground">
                Landa is a platform for connecting people — we don't handle payments, deposits, or rental agreements. Any financial transactions happen directly between users, off-platform. Always protect yourself and trust your instincts.
              </p>
            </div>

            <section className="mt-8">
              <h3 className="text-xl font-semibold mb-4">Need Help?</h3>
              <p className="text-muted-foreground">
                If you've experienced a scam or have safety concerns, contact us via our{' '}
                {contactFormUrl ? (
                  <a
                    href={contactFormUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    contact form
                  </a>
                ) : (
                  'contact form'
                )}
                .
              </p>
            </section>
          </div>
        </div>
      </div>
    </Layout>
  );
}
