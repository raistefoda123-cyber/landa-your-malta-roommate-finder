import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export function Footer() {
  const feedbackUrl = import.meta.env.VITE_FEEDBACK_URL?.trim();

  return (
    <footer className="bg-secondary/50 border-t border-border">
      <div className="landa-container py-12">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-lg">L</span>
              </div>
              <span className="text-xl font-bold text-foreground">Landa</span>
            </Link>
            <p className="text-sm text-muted-foreground">
              The easiest way to find flatmates in Malta. 
              Post ads, browse listings, and message directly.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold mb-4">Find</h4>
            <ul className="space-y-2">
              <li>
                <Link to="/rooms" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  Available Rooms
                </Link>
              </li>
              <li>
                <Link to="/flatmates" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  People Looking
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="font-semibold mb-4">Support</h4>
            <ul className="space-y-2">
              <li>
                <Link to="/how-it-works" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/safety" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  Safety Tips
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-semibold mb-4">Legal</h4>
            <ul className="space-y-2">
              <li>
                <Link to="/privacy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h4 className="font-semibold mb-4">Resources</h4>
            <ul className="space-y-2">
              <li>
                <Link to="/blog" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  Blog
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border mt-8 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            Ac {new Date().getFullYear()} Landa. All rights reserved.
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
            {feedbackUrl && (
              <a href={feedbackUrl} target="_blank" rel="noreferrer" className="w-full sm:w-auto">
                <Button variant="outline" className="w-full sm:w-auto h-11">Feedback</Button>
              </a>
            )}
            <p className="text-sm text-muted-foreground">
              Made with care for Malta
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
