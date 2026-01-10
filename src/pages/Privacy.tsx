import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { ArrowLeft } from 'lucide-react';
import { Seo } from '@/components/Seo';

export default function Privacy() {
  const contactFormUrl = import.meta.env.VITE_CONTACT_FORM_URL?.trim();

  return (
    <Layout>
      <Seo
        title="Privacy Policy | Landa"
        description="Learn how Landa collects and uses data for rooms and flatmates in Malta."
      />
      <div className="landa-container py-12">
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8">
          <ArrowLeft className="w-4 h-4" />
          Back to home
        </Link>

        <div className="max-w-3xl">
          <h1 className="text-4xl font-bold mb-2">Privacy Policy</h1>
          <p className="text-muted-foreground mb-8">Last updated: January 2025</p>

          <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8">
            <section>
              <h2 className="text-2xl font-semibold mb-4">Overview</h2>
              <p className="text-muted-foreground leading-relaxed">
                Landa is a flatmate-finding platform for Malta. We respect your privacy and are committed to protecting your personal data. This policy explains what data we collect, why we collect it, and your rights under GDPR and Maltese law.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">What Data We Collect</h2>
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-medium mb-2">Account Information</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    When you create an account, we collect your email address and full name. Your name is displayed publicly to build trust in the community. You may optionally add a bio and WhatsApp number.
                  </p>
                </div>
                <div>
                  <h3 className="text-lg font-medium mb-2">Ads & Listings</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    When you post an ad, we store the ad content (title, description, location, budget range, photos) and associate it with your account. Active ads are publicly visible.
                  </p>
                </div>
                <div>
                  <h3 className="text-lg font-medium mb-2">Messages</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Messages you send and receive on the platform are stored to facilitate communication between users. Messages are only visible to conversation participants.
                  </p>
                </div>
                <div>
                  <h3 className="text-lg font-medium mb-2">Technical Data</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    We collect basic usage data (page views, timestamps) to improve the platform. We do not use tracking cookies for advertising.
                  </p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">Why We Collect Data</h2>
              <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                <li>To provide the core service: posting ads, messaging, and finding flatmates</li>
                <li>To send you important notifications (e.g., ad expiry reminders)</li>
                <li>To enforce our Terms of Service and maintain platform safety</li>
                <li>To improve the platform based on usage patterns</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">Ad Expiry & Email Reminders</h2>
              <p className="text-muted-foreground leading-relaxed">
                Ads automatically expire after 15 days. We send reminder emails at 3 days and 1 day before expiry to give you time to refresh your listing. These emails are transactional (not marketing) and are essential to the service.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">Third-Party Services</h2>
              <p className="text-muted-foreground leading-relaxed">
                We use trusted third-party service providers to host our infrastructure, manage authentication, and send transactional emails. These providers process data only as necessary to operate the platform and comply with GDPR. All infrastructure is hosted within the European Union.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">Data Retention</h2>
              <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                <li>Account data is retained while your account is active</li>
                <li>Archived ads are retained for 90 days, then permanently deleted</li>
                <li>Messages are retained while both conversation participants have active accounts</li>
                <li>You can request account deletion at any time</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">Your Rights (GDPR)</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                Under GDPR and Maltese data protection law, you have the right to:
              </p>
              <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                <li><strong>Access</strong> — Request a copy of your personal data</li>
                <li><strong>Rectification</strong> — Correct inaccurate data</li>
                <li><strong>Erasure</strong> — Request deletion of your data ("right to be forgotten")</li>
                <li><strong>Portability</strong> — Receive your data in a portable format</li>
                <li><strong>Object</strong> — Object to certain processing of your data</li>
              </ul>
              <p className="text-muted-foreground leading-relaxed mt-4">
                For questions or data requests, please contact us via our{' '}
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

            <section>
              <h2 className="text-2xl font-semibold mb-4">Contact</h2>
              <p className="text-muted-foreground leading-relaxed">
                For questions or data requests, please contact us via our{' '}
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
