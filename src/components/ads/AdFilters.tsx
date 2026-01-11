import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { MaltaLocation } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Search, SlidersHorizontal, X } from 'lucide-react';

interface AdFiltersProps {
  lockedType?: 'looking_for_flatmate' | 'offering_room' | null;
  selectedLocationId?: string | null;
  onLocationChange?: (locationId: string | null) => void;
}

export function AdFilters({ lockedType, selectedLocationId, onLocationChange }: AdFiltersProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [locations, setLocations] = useState<MaltaLocation[]>([]);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    const fetchLocations = async () => {
      const { data } = await supabase
        .from('malta_locations')
        .select('*')
        .order('name');
      if (data) {
        setLocations(data);
      }
    };
    fetchLocations();
  }, []);

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
  }, [searchParams]);

  const updateFilter = (key: string, value: string | null) => {
    if (key === 'location' && onLocationChange) {
      const resolvedValue = value && value !== 'all' ? value : null;
      onLocationChange(resolvedValue);
      return;
    }
    if (key === 'type' && lockedType) return;
    const params = new URLSearchParams(searchParams);
    if (value && value !== 'all') {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    setSearchParams(params);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilter('search', search || null);
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams());
    setSearch('');
  };

  const hasActiveFilters = searchParams.toString().length > 0;

  const currentType = lockedType || searchParams.get('type') || 'all';
  const currentLocation = selectedLocationId || searchParams.get('location') || 'all';
  const currentMinBudget = searchParams.get('minBudget') || '';
  const currentMaxBudget = searchParams.get('maxBudget') || '';

  const FilterContent = () => (
    <div className="space-y-6">
      {/* Ad Type */}
      <div className="space-y-2">
        <Label>Ad Type</Label>
        <Select
          value={currentType}
          onValueChange={(v) => updateFilter('type', v)}
          disabled={Boolean(lockedType)}
        >
          <SelectTrigger>
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="offering_room">Rooms Available</SelectItem>
            <SelectItem value="looking_for_flatmate">Looking for Room</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Location */}
      <div className="space-y-2">
        <Label>Location</Label>
        <Select
          value={currentLocation}
          onValueChange={(v) => updateFilter('location', v)}
        >
          <SelectTrigger>
            <SelectValue placeholder="All locations" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All locations</SelectItem>
            {locations.map(loc => (
              <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Budget Range */}
      <div className="space-y-2">
        <Label>Budget Range (€/month)</Label>
        <div className="flex gap-2">
          <Input
            type="number"
            placeholder="Min"
            value={currentMinBudget}
            onChange={(e) => updateFilter('minBudget', e.target.value || null)}
            className="landa-input"
          />
          <Input
            type="number"
            placeholder="Max"
            value={currentMaxBudget}
            onChange={(e) => updateFilter('maxBudget', e.target.value || null)}
            className="landa-input"
          />
        </div>
      </div>

      {hasActiveFilters && (
        <Button variant="outline" onClick={clearFilters} className="w-full">
          <X className="w-4 h-4 mr-2" />
          Clear all filters
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Search bar */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search ads..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="landa-input pl-10"
          />
        </div>
        <Button type="submit" className="landa-btn-primary">
          Search
        </Button>
        
        {/* Mobile filter button */}
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="md:hidden">
              <SlidersHorizontal className="w-5 h-5" />
            </Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Filters</SheetTitle>
              <SheetDescription>
                Refine your search
              </SheetDescription>
            </SheetHeader>
            <div className="mt-6">
              <FilterContent />
            </div>
          </SheetContent>
        </Sheet>
      </form>

      {/* Desktop filters */}
      <div className="hidden md:block">
        <div className="landa-card p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Select
              value={currentType}
              onValueChange={(v) => updateFilter('type', v)}
              disabled={Boolean(lockedType)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Ad Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="offering_room">Rooms Available</SelectItem>
                <SelectItem value="looking_for_flatmate">Looking for Room</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={currentLocation}
              onValueChange={(v) => updateFilter('location', v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Location" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All locations</SelectItem>
                {locations.map(loc => (
                  <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex gap-2">
              <Input
                type="number"
                placeholder="Min €"
                value={currentMinBudget}
                onChange={(e) => updateFilter('minBudget', e.target.value || null)}
                className="landa-input"
              />
              <Input
                type="number"
                placeholder="Max €"
                value={currentMaxBudget}
                onChange={(e) => updateFilter('maxBudget', e.target.value || null)}
                className="landa-input"
              />
            </div>

            {hasActiveFilters && (
              <Button variant="ghost" onClick={clearFilters} className="text-muted-foreground">
                <X className="w-4 h-4 mr-2" />
                Clear
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
