import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Ad } from '@/lib/types';
import { AdCard } from './AdCard';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

interface RelatedAdsProps {
  currentAd: Ad;
  limit?: number;
}

export function RelatedAds({ currentAd, limit = 4 }: RelatedAdsProps) {
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchRelatedAds = async () => {
      setLoading(true);
      try {
        // Calculate price range for similarity (±30% of current ad's midpoint)
        const midBudget = (currentAd.budget_min + currentAd.budget_max) / 2;
        const minRange = Math.max(0, midBudget * 0.7);
        const maxRange = midBudget * 1.3;

        // Fetch ads with same type, preferring same location
        const { data, error } = await supabase
          .from('ads')
          .select(`
            *,
            location:malta_locations(*)
          `)
          .eq('status', 'active')
          .eq('ad_type', currentAd.ad_type)
          .neq('id', currentAd.id)
          .gte('budget_max', minRange)
          .lte('budget_min', maxRange)
          .order('is_featured', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(limit * 2); // Fetch extra for filtering

        if (error) throw error;

        if (data && data.length > 0) {
          const userIds = [...new Set(data.map((ad) => ad.user_id))];
          const { data: profileData, error: profileError } = userIds.length > 0
            ? await supabase
                .from('profiles_public')
                .select('id, full_name, bio, avatar_url, created_at')
                .in('id', userIds)
            : { data: [], error: null };
          if (profileError) {
            console.warn('Public profiles unavailable:', profileError);
            toast({
              title: 'Profile data unavailable',
              description: 'Public profile info is not accessible yet. Showing limited details.',
              variant: 'destructive',
            });
          }
          const profileMap = new Map((profileData || []).map((profile) => [profile.id, profile]));
          const fallbackProfile = {
            id: '',
            full_name: 'User',
            bio: null,
            avatar_url: null,
            created_at: new Date(0).toISOString(),
          };

          // Sort to prioritize same/nearby location
          const sorted = data.sort((a, b) => {
            // Same location gets priority
            if (a.location_id === currentAd.location_id && b.location_id !== currentAd.location_id) return -1;
            if (b.location_id === currentAd.location_id && a.location_id !== currentAd.location_id) return 1;
            
            // Same region gets secondary priority
            const aRegion = a.location?.region;
            const bRegion = b.location?.region;
            const currentRegion = currentAd.location?.region;
            if (aRegion === currentRegion && bRegion !== currentRegion) return -1;
            if (bRegion === currentRegion && aRegion !== currentRegion) return 1;
            
            return 0;
          }).slice(0, limit);

          // Fetch images for each ad
          const adsWithImages = await Promise.all(
            sorted.map(async (ad) => {
              const { data: imageData } = await supabase
                .from('ad_images')
                .select('*')
                .eq('ad_id', ad.id)
                .order('is_primary', { ascending: false });
              
              return {
                ...ad,
                profile: profileMap.get(ad.user_id) || { ...fallbackProfile, id: ad.user_id },
                images: imageData || [],
              } as Ad;
            })
          );

          setAds(adsWithImages);
        }
      } catch (error) {
        console.error('Error fetching related ads:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchRelatedAds();
  }, [currentAd.id, currentAd.ad_type, currentAd.location_id, currentAd.budget_min, currentAd.budget_max, limit]);

  if (loading) {
    return (
      <div className="mt-12">
        <h2 className="text-xl font-semibold text-foreground mb-6">Similar Listings</h2>
        <div className="grid gap-6 md:grid-cols-2">
          {[...Array(2)].map((_, i) => (
            <Skeleton key={i} className="h-80 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (ads.length === 0) {
    return null;
  }

  return (
    <div className="mt-12 pt-8 border-t border-border">
      <h2 className="text-xl font-semibold text-foreground mb-6">Similar Listings</h2>
      <div className="grid gap-6 md:grid-cols-2">
        {ads.map((ad) => (
          <AdCard key={ad.id} ad={ad} />
        ))}
      </div>
    </div>
  );
}
