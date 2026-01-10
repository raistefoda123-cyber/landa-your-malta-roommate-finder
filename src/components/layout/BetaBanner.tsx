import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

const STORAGE_KEY = 'landa-beta-banner-dismissed';

export function BetaBanner() {
  const [visible, setVisible] = useState(false);
  // Feedback link is optional and driven by VITE_FEEDBACK_URL.
  const feedbackUrl = import.meta.env.VITE_FEEDBACK_URL?.trim();

  useEffect(() => {
    try {
      const dismissed = localStorage.getItem(STORAGE_KEY);
      if (dismissed !== '1') {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  const handleDismiss = () => {
    setVisible(false);
    // Persist dismissal locally for this browser.
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  if (!visible) return null;

  return (
    <div className="bg-accent/10 border-b border-border">
      <div className="landa-container py-2.5 flex items-center gap-3">
        <p className="text-sm text-foreground">
          <span className="font-medium">Public Beta</span> - things may change. Feedback welcome{' '}
          {feedbackUrl ? (
            <a
              href={feedbackUrl}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2"
            >
              here
            </a>
          ) : (
            'here'
          )}
          .
        </p>
        <Button
          variant="ghost"
          size="icon"
          className="ml-auto h-8 w-8"
          onClick={handleDismiss}
          aria-label="Dismiss beta banner"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
