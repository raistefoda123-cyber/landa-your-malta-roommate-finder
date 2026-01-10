import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { ArrowLeft } from 'lucide-react';
import { Seo } from '@/components/Seo';

export default function Terms() {
  const contactFormUrl = import.meta.env.VITE_CONTACT_FORM_URL?.trim();

  return (
    <Layout>
      <Seo
        title="Terms of Service | Landa"
        description="Read the terms for using Landa to find rooms and flatmates in Malta."
      />
      <div className="landa-container py-12">
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8">
          <ArrowLeft className="w-4 h-4" />
          Back to home
        </Link>

        <div className="max-w-3xl">
          <h1 className="text-4xl font-bold mb-2">Terms of Service</h1>
          <p className="text-muted-foreground mb-8">Last updated: January 2025</p>

          <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8">
            <section>
              <h2 className="text-2xl font-semibold mb-4">1. Platform Role</h2>
              <p className="text-muted-foreground leading-relaxed">
                Landa is a listing and messaging platform that helps people in Malta find flatmates and shared accommodation. We provide the tools to connect — nothing more.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-4">
                <strong>Landa is not:</strong>
              </p>
              <ul className="list-disc list-inside space-y-2 text-muted-foreground mt-2">
                <li>A real estate agent, broker, or property manager</li>
                <li>A party to any agreement between users</li>
                <li>Responsible for verifying listings or user claims</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">2. No Payments or Escrow</h2>
              <p className="text-muted-foreground leading-relaxed">
                Landa does not handle payments, deposits, or escrow of any kind. There is no payment processing or guarantee service on this platform.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-4">
                <strong>All financial transactions happen off-platform, entirely at your own risk.</strong> Never send money to someone you haven't met in person and whose listing you haven't verified.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">3. User Responsibility</h2>
              <p className="text-muted-foreground leading-relaxed">
                When using Landa, you are responsible for:
              </p>
              <ul className="list-disc list-inside space-y-2 text-muted-foreground mt-4">
                <li>Verifying listings before making any commitments</li>
                <li>Visiting properties in person before agreeing to rent</li>
                <li>Conducting your own due diligence on other users</li>
                <li>Agreeing on terms directly with the other party</li>
                <li>Ensuring your conduct complies with Maltese law</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">4. Content & Conduct</h2>
              <p className="text-muted-foreground leading-relaxed">
                You are fully responsible for the accuracy and legality of any ads, messages, or other content you post on Landa.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-4">
                <strong>Prohibited content and behavior includes:</strong>
              </p>
              <ul className="list-disc list-inside space-y-2 text-muted-foreground mt-2">
                <li>Fraudulent or misleading listings</li>
                <li>Discriminatory content (based on race, gender, religion, nationality, etc.)</li>
                <li>Harassment, abuse, or threatening behavior</li>
                <li>Spam or commercial advertising unrelated to flatmate-finding</li>
                <li>Illegal activity of any kind</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">5. Moderation Rights</h2>
              <p className="text-muted-foreground leading-relaxed">
                Landa reserves the right to:
              </p>
              <ul className="list-disc list-inside space-y-2 text-muted-foreground mt-4">
                <li>Remove or archive any ad without notice</li>
                <li>Suspend or terminate user accounts</li>
                <li>Take action based on user reports or policy violations</li>
              </ul>
              <p className="text-muted-foreground leading-relaxed mt-4">
                We are under no obligation to host, maintain, or restore any listing or account. Moderation decisions are made at our sole discretion.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">6. Ad Lifecycle</h2>
              <p className="text-muted-foreground leading-relaxed">
                Ads automatically expire 15 days after posting. You will receive email reminders at 3 days and 1 day before expiry. Expired ads are archived and no longer visible to other users.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-4">
                You can refresh your ad at any time to extend the expiry date by another 15 days. This helps keep listings current and relevant.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">7. Messaging</h2>
              <p className="text-muted-foreground leading-relaxed">
                The messaging system is provided "as-is" to facilitate communication between users. Landa is not responsible for the content of messages or for any agreements made through the platform.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-4">
                Do not share sensitive personal information (bank details, ID documents) through messages.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">8. Limitation of Liability</h2>
              <p className="text-muted-foreground leading-relaxed">
                To the fullest extent permitted by law, Landa and its operators are not liable for:
              </p>
              <ul className="list-disc list-inside space-y-2 text-muted-foreground mt-4">
                <li>Disputes between users</li>
                <li>Financial losses from off-platform transactions</li>
                <li>Damages arising from reliance on user-generated content</li>
                <li>Service interruptions or technical issues</li>
              </ul>
              <p className="text-muted-foreground leading-relaxed mt-4">
                You use Landa at your own risk.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">9. Governing Law</h2>
              <p className="text-muted-foreground leading-relaxed">
                These Terms are governed by the laws of Malta. Any disputes arising from the use of Landa shall be subject to the exclusive jurisdiction of the Maltese courts.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">10. Changes to Terms</h2>
              <p className="text-muted-foreground leading-relaxed">
                We may update these Terms from time to time. Continued use of Landa after changes constitutes acceptance of the updated Terms.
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
