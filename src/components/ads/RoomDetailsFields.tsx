import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Bed, Bath } from 'lucide-react';

interface RoomDetailsFieldsProps {
  bedrooms: number | null;
  bathrooms: number | null;
  onBedroomsChange: (value: number | null) => void;
  onBathroomsChange: (value: number | null) => void;
  adType: string;
}

export function RoomDetailsFields({
  bedrooms,
  bathrooms,
  onBedroomsChange,
  onBathroomsChange,
  adType,
}: RoomDetailsFieldsProps) {
  // Only show for offering_room ads
  if (adType !== 'offering_room') {
    return null;
  }

  return (
    <div className="space-y-2">
      <Label>Room Details (optional)</Label>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="bedrooms" className="text-sm flex items-center gap-1.5 text-muted-foreground">
            <Bed className="w-4 h-4" />
            Bedrooms
          </Label>
          <Input
            id="bedrooms"
            type="number"
            placeholder="e.g., 2"
            value={bedrooms ?? ''}
            onChange={(e) => {
              const val = e.target.value;
              onBedroomsChange(val === '' ? null : parseInt(val, 10));
            }}
            min={0}
            max={20}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bathrooms" className="text-sm flex items-center gap-1.5 text-muted-foreground">
            <Bath className="w-4 h-4" />
            Bathrooms
          </Label>
          <Input
            id="bathrooms"
            type="number"
            placeholder="e.g., 1"
            value={bathrooms ?? ''}
            onChange={(e) => {
              const val = e.target.value;
              onBathroomsChange(val === '' ? null : parseInt(val, 10));
            }}
            min={0}
            max={10}
          />
        </div>
      </div>
    </div>
  );
}
