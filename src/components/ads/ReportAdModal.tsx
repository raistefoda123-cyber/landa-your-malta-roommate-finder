import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Flag, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface ReportAdModalProps {
  adId: string;
  adTitle: string;
  isOpen: boolean;
  onClose: () => void;
}

const REPORT_REASONS = [
  { value: 'spam', label: 'Spam or fake listing' },
  { value: 'misleading', label: 'Misleading or inaccurate information' },
  { value: 'scam', label: 'Suspected scam' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'other', label: 'Other' },
] as const;

type ReportReason = typeof REPORT_REASONS[number]['value'];

export function ReportAdModal({ adId, adTitle, isOpen, onClose }: ReportAdModalProps) {
  const { user } = useAuth();
  const [reason, setReason] = useState<ReportReason | ''>('');
  const [details, setDetails] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (!user || !reason) return;

    setLoading(true);
    try {
      // Check for existing report
      const { data: existingReport } = await supabase
        .from('reports')
        .select('id')
        .eq('reporter_id', user.id)
        .eq('reported_ad_id', adId)
        .maybeSingle();

      if (existingReport) {
        toast({
          title: "Already reported",
          description: "You've already reported this listing. Our team will review it.",
          variant: "default",
        });
        onClose();
        return;
      }

      // Submit the report
      const { error } = await supabase
        .from('reports')
        .insert({
          reporter_id: user.id,
          reported_ad_id: adId,
          reason,
          details: details.trim() || null,
        });

      if (error) throw error;

      setSubmitted(true);
    } catch (error) {
      console.error('Error submitting report:', error);
      toast({
        title: "Something went wrong",
        description: "We couldn't submit your report. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setReason('');
    setDetails('');
    setSubmitted(false);
    onClose();
  };

  if (submitted) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <div className="flex flex-col items-center text-center py-6">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <CheckCircle className="w-6 h-6 text-primary" />
            </div>
            <DialogTitle className="text-xl mb-2">Thanks for letting us know</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              We take reports seriously. Our team will review this listing and take action if needed.
              We won't notify the poster about who reported.
            </DialogDescription>
            <Button onClick={handleClose} className="mt-6">
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Flag className="w-5 h-5 text-muted-foreground" />
            <DialogTitle>Report this listing</DialogTitle>
          </div>
          <DialogDescription>
            Help us keep Landa safe. Reports are confidential and reviewed by our team.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-3">
            <Label className="text-base font-medium">Why are you reporting this?</Label>
            <RadioGroup value={reason} onValueChange={(v) => setReason(v as ReportReason)}>
              {REPORT_REASONS.map((r) => (
                <div key={r.value} className="flex items-center space-x-3 py-2">
                  <RadioGroupItem value={r.value} id={r.value} />
                  <Label htmlFor={r.value} className="font-normal cursor-pointer">
                    {r.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label htmlFor="details" className="text-base font-medium">
              Additional details <span className="text-muted-foreground font-normal">(optional)</span>
            </Label>
            <Textarea
              id="details"
              placeholder="Any specific concerns or information that might help us review this listing..."
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className="resize-none"
              rows={3}
              maxLength={500}
            />
            <p className="text-xs text-muted-foreground text-right">
              {details.length}/500
            </p>
          </div>

          <div className="flex items-start gap-2 p-3 bg-muted/50 rounded-lg">
            <AlertCircle className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
            <p className="text-sm text-muted-foreground">
              False reports waste our team's time. Please only report genuine concerns.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!reason || loading}>
            {loading ? 'Submitting...' : 'Submit Report'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
