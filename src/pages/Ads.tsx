import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { AdCard } from '@/components/ads/AdCard';
import { AdFilters } from '@/components/ads/AdFilters';
import { useAds } from '@/hooks/useAds';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Plus, Search } from 'lucide-react';

export default function Ads() {
  const { ads, loading } = useAds();
  const { user } = useAuth();

  return (
    <Layout>
      <div className="landa-section">
        <div className="landa-container">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
                Find Your Perfect Match
              </h1>
              <p className="text-muted-foreground">
                Browse {ads.length > 0 ? `${ads.length} active listings` : 'listings'} in Malta
              </p>
            </div>
            {user && (
              <Link to="/ads/create">
                <Button className="landa-btn-primary gap-2">
                  <Plus className="w-4 h-4" />
                  Post Ad
                </Button>
              </Link>
            )}
          </div>

          {/* Filters */}
          <AdFilters />

          {/* Results */}
          <div className="mt-8">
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
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                  <Search className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-2">No listings match your filters</h3>
                <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                  Try adjusting your filters, or be the first to post in this category!
                </p>
                {user ? (
                  <Link to="/ads/create">
                    <Button className="landa-btn-primary">Post a Free Ad</Button>
                  </Link>
                ) : (
                  <Link to="/auth">
                    <Button className="landa-btn-primary">Sign In to Post</Button>
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {ads.map(ad => (
                  <AdCard key={ad.id} ad={ad} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
