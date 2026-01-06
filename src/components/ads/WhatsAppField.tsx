import { useState, useEffect } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Phone } from 'lucide-react';

interface WhatsAppFieldProps {
  whatsappVisible: boolean;
  whatsappNumber: string;
  profileWhatsApp?: string | null;
  onVisibilityChange: (visible: boolean) => void;
  onNumberChange: (number: string) => void;
  error?: string;
}

export function WhatsAppField({
  whatsappVisible,
  whatsappNumber,
  profileWhatsApp,
  onVisibilityChange,
  onNumberChange,
  error,
}: WhatsAppFieldProps) {
  const [useProfileNumber, setUseProfileNumber] = useState(false);

  // Pre-fill from profile if available and no number is set
  useEffect(() => {
    if (profileWhatsApp && !whatsappNumber) {
      onNumberChange(profileWhatsApp);
      setUseProfileNumber(true);
    }
  }, [profileWhatsApp]);

  const handleVisibilityChange = (checked: boolean) => {
    onVisibilityChange(checked);
    // If enabling and profile has a number, pre-fill it
    if (checked && profileWhatsApp && !whatsappNumber) {
      onNumberChange(profileWhatsApp);
      setUseProfileNumber(true);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3 p-4 rounded-lg bg-secondary/50">
        <Checkbox
          id="whatsapp"
          checked={whatsappVisible}
          onCheckedChange={(checked) => handleVisibilityChange(checked as boolean)}
        />
        <div className="flex-1">
          <Label htmlFor="whatsapp" className="font-medium cursor-pointer">
            Show my WhatsApp number on this ad
          </Label>
          <p className="text-sm text-muted-foreground mt-0.5">
            Allow others to contact you directly via WhatsApp
          </p>
        </div>
      </div>

      {whatsappVisible && (
        <div className="space-y-2 pl-7">
          <Label htmlFor="whatsapp_number" className="flex items-center gap-2">
            <Phone className="w-4 h-4" />
            WhatsApp Number
          </Label>
          <Input
            id="whatsapp_number"
            type="tel"
            placeholder="+356 9999 9999"
            value={whatsappNumber}
            onChange={(e) => {
              onNumberChange(e.target.value);
              setUseProfileNumber(false);
            }}
            className={error ? 'border-destructive' : ''}
          />
          {profileWhatsApp && !useProfileNumber && whatsappNumber !== profileWhatsApp && (
            <button
              type="button"
              onClick={() => {
                onNumberChange(profileWhatsApp);
                setUseProfileNumber(true);
              }}
              className="text-xs text-primary hover:underline"
            >
              Use profile number ({profileWhatsApp})
            </button>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <p className="text-xs text-muted-foreground">
            Include country code (e.g., +356 for Malta)
          </p>
        </div>
      )}
    </div>
  );
}
