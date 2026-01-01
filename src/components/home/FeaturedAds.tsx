import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Ad } from '@/lib/types';
import { AdCard } from '@/components/ads/AdCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowRight } from 'lucide-react';

export function FeaturedAds() {
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAds = async () => {
      const { data } = await supabase
        .from('ads')
        .select(`
          *,
          location:malta_locations(*),
          profile:profiles(*)
        `)
        .eq('status', 'active')
        .order('is_featured', { ascending: false })
        .order('is_priority', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(6);

      if (data) {
        // Fetch languages for each ad
        const adsWithLanguages = await Promise.all(
          data.map(async (ad) => {
            const { data: langData } = await supabase
              .from('ad_languages')
              .select('language:languages(*)')
              .eq('ad_id', ad.id);
            
            return {
              ...ad,
              languages: langData?.map(l => l.language) || [],
            } as Ad;
          })
        );
        setAds(adsWithLanguages);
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
              Latest Listings
            </h2>
            <p className="text-muted-foreground">
              Fresh opportunities updated daily
            </p>
          </div>
          <Link to="/ads" className="hidden sm:block">
            <Button variant="ghost" className="gap-2">
              View all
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
          <div className="text-center py-16">
            <p className="text-muted-foreground mb-4">No listings yet. Be the first to post!</p>
            <Link to="/ads/create">
              <Button className="landa-btn-primary">Post Your Ad</Button>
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
                  View all listings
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
