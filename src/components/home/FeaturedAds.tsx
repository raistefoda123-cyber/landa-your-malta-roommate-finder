import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Ad } from '@/lib/types';
import { AdCard } from '@/components/ads/AdCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { ArrowRight } from 'lucide-react';

export function FeaturedAds() {
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchAds = async () => {
        const { data } = await supabase
          .from('ads')
          .select(`
            *,
            location:malta_locations(*)
          `)
        .eq('status', 'active')
        .order('is_featured', { ascending: false })
        .order('is_priority', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(6);

      if (data) {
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

        // Fetch languages and images for each ad
        const adsWithDetails = await Promise.all(
          data.map(async (ad) => {
            const [langResult, imageResult] = await Promise.all([
              supabase
                .from('ad_languages')
                .select('language:languages(*)')
                .eq('ad_id', ad.id),
              supabase
                .from('ad_images')
                .select('*')
                .eq('ad_id', ad.id)
                .order('is_primary', { ascending: false }),
            ]);
            
            return {
              ...ad,
              profile: profileMap.get(ad.user_id) || { ...fallbackProfile, id: ad.user_id },
              languages: langResult.data?.map(l => l.language) || [],
              images: imageResult.data || [],
            } as Ad;
          })
        );
        setAds(adsWithDetails);
      }
      setLoading(false);
    };

    fetchAds();
  }, []);

  return (
    <section className="landa-section bg-secondary/30">
      <div className="landa-container">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
              Recently Posted
            </h2>
            <p className="text-muted-foreground">
              New listings added daily — check back often
            </p>
          </div>
          <Link to="/ads" className="hidden sm:block">
            <Button variant="ghost" className="gap-2">
              See all listings
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="landa-card p-5">
                <div className="flex items-center gap-3 mb-4">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-full mb-4" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ))}
          </div>
        ) : ads.length === 0 ? (
          <div className="text-center py-16 landa-card">
            <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
              <ArrowRight className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-2">No listings yet</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Be the first to post! Your ad will be live for 15 days and reach people actively looking.
            </p>
            <Link to="/ads/create">
              <Button className="landa-btn-primary">Post the First Ad</Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {ads.map(ad => (
                <AdCard key={ad.id} ad={ad} />
              ))}
            </div>
            <div className="text-center mt-8 sm:hidden">
              <Link to="/ads">
                <Button variant="outline" className="gap-2">
                  See all listings
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
