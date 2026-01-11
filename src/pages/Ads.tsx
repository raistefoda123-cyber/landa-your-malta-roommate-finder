import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { AdCard } from '@/components/ads/AdCard';
import { AdFilters } from '@/components/ads/AdFilters';
import { useAds, useLocationsAndLanguages } from '@/hooks/useAds';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Plus, Search } from 'lucide-react';
import { Seo } from '@/components/Seo';
import { locationRegistry, slugifyLocation } from '@/lib/locationRegistry';
import { useEffect } from 'react';

export default function Ads() {
  const { locationSlug } = useParams<{ locationSlug?: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { locations, loading: locationsLoading } = useLocationsAndLanguages();

  const isRoomsRoute =
    location.pathname === '/rooms' || location.pathname.startsWith('/rooms/');
  const isFlatmatesRoute =
    location.pathname === '/flatmates' || location.pathname.startsWith('/flatmates/');
  const forcedType = isRoomsRoute
    ? 'offering_room'
    : isFlatmatesRoute
    ? 'looking_for_flatmate'
    : null;

  const legacyType = location.pathname === '/ads'
    ? searchParams.get('type')
    : null;
  const legacyTypeClean = legacyType === 'offering_room' || legacyType === 'looking_for_flatmate'
    ? legacyType
    : null;
  const legacyLocationId = location.pathname === '/ads'
    ? searchParams.get('location')
    : null;

  const registryMatch = locationSlug
    ? locationRegistry.find((entry) => entry.slug === locationSlug)
    : null;
  const resolvedLocation = locationSlug
    ? locations.find((loc) => loc.id === registryMatch?.id)
      || locations.find(
        (loc) => loc.name.toLowerCase() === registryMatch?.name.toLowerCase()
      )
      || locations.find((loc) => slugifyLocation(loc.name) === locationSlug)
    : legacyLocationId
    ? locations.find((loc) => loc.id === legacyLocationId)
    : null;

  const forcedLocationId = (isRoomsRoute || isFlatmatesRoute)
    ? (resolvedLocation?.id || null)
    : null;
  const locationNotFound =
    Boolean(locationSlug) && !locationsLoading && !resolvedLocation;

  const siteUrl = import.meta.env.VITE_SITE_URL?.trim();
  const origin = siteUrl || (typeof window !== 'undefined' ? window.location.origin : 'https://landamalta.com');

  const getSlugForLocationId = (locationId: string) => {
    const match = locationRegistry.find((entry) => entry.id === locationId);
    if (match?.slug) return match.slug;
    const locationMatch = locations.find((loc) => loc.id === locationId);
    if (!locationMatch) return null;
    const registryByName = locationRegistry.find(
      (entry) => slugifyLocation(entry.name) === slugifyLocation(locationMatch.name)
    );
    return registryByName?.slug || slugifyLocation(locationMatch.name);
  };

  const legacyParams = new URLSearchParams(searchParams);
  legacyParams.delete('type');
  legacyParams.delete('location');
  const hasLegacyExtraParams = legacyParams.toString().length > 0;
  const legacyBasePath = legacyTypeClean === 'offering_room'
    ? '/rooms'
    : legacyTypeClean === 'looking_for_flatmate'
    ? '/flatmates'
    : null;
  const legacyLocationSlug = legacyLocationId ? getSlugForLocationId(legacyLocationId) : null;
  const legacyCanonical = legacyBasePath && !hasLegacyExtraParams && (!legacyLocationId || legacyLocationSlug)
    ? `${origin}${legacyLocationSlug ? `${legacyBasePath}/${legacyLocationSlug}` : legacyBasePath}`
    : undefined;

  const canonicalUrl = (isRoomsRoute || isFlatmatesRoute)
    ? `${origin}${location.pathname}`
    : legacyCanonical;

  const effectiveType = forcedType || legacyTypeClean;
  const listingTitle = effectiveType === 'offering_room'
    ? 'Rooms for Rent'
    : effectiveType === 'looking_for_flatmate'
    ? 'Find Flatmates'
    : 'Listings';
  const locationLabel = resolvedLocation?.name
    ? `${resolvedLocation.name}, Malta`
    : 'Malta';
  const seoTitle = effectiveType
    ? `${listingTitle} in ${locationLabel} | Landa`
    : 'Listings | Landa';
  const seoDescription = effectiveType
    ? `${listingTitle} in ${locationLabel}. Fresh listings from real people, no agents.`
    : 'Browse fresh rooms and flatmates in Malta. Filter by budget, location, and move-in needs.';

  const { ads: filteredAds, loading: filteredLoading, loadMore: filteredLoadMore, loadingMore: filteredLoadingMore, hasMore: filteredHasMore } = useAds({
    pageSize: 12,
    forcedType: forcedType || undefined,
    forcedLocationId: forcedLocationId || undefined,
  });
  const jsonLd = (isRoomsRoute || isFlatmatesRoute)
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        itemListElement: filteredAds.map((ad, index) => {
          const adUrl = `${origin}/ads/${ad.id}`;
          const item: Record<string, unknown> = {
            '@type': 'ListItem',
            position: index + 1,
            url: adUrl,
            name: ad.title,
          };

          const details: Record<string, unknown> = {
            '@type': 'Thing',
            name: ad.title,
            url: adUrl,
          };

          if (ad.images && ad.images.length > 0) {
            details.image = ad.images[0].url;
          }
          if (ad.location?.name) {
            details.address = {
              '@type': 'PostalAddress',
              addressLocality: ad.location.name,
              addressRegion: ad.location.region || 'Malta',
              addressCountry: 'MT',
            };
          }
          if (ad.budget_min) {
            details.offers = {
              '@type': 'Offer',
              price: ad.budget_min,
              priceCurrency: 'EUR',
            };
          }

          item.item = details;
          return item;
        }),
      }
    : null;

  useEffect(() => {
    if (location.pathname !== '/ads') return;
    if (!legacyBasePath || hasLegacyExtraParams) return;
    if (legacyLocationId && !legacyLocationSlug) return;
    const target = legacyLocationSlug
      ? `${legacyBasePath}/${legacyLocationSlug}`
      : legacyBasePath;
    if (target !== location.pathname) {
      navigate(target, { replace: true });
    }
  }, [
    location.pathname,
    legacyBasePath,
    legacyLocationId,
    legacyLocationSlug,
    hasLegacyExtraParams,
    navigate,
  ]);

  const handleLocationChange = (locationId: string | null) => {
    if (!forcedType) return;
    const basePath = forcedType === 'offering_room' ? '/rooms' : '/flatmates';
    const params = new URLSearchParams(searchParams);
    params.delete('location');
    params.delete('type');
    const query = params.toString();

    if (!locationId) {
      navigate(`${basePath}${query ? `?${query}` : ''}`);
      return;
    }

    const slug = getSlugForLocationId(locationId);
    if (!slug) {
      navigate(`${basePath}${query ? `?${query}` : ''}`);
      return;
    }

    navigate(`${basePath}/${slug}${query ? `?${query}` : ''}`);
  };

  return (
    <Layout>
      <Seo
        title={seoTitle}
        description={seoDescription}
        canonicalUrl={canonicalUrl}
        jsonLd={jsonLd}
      />
      {locationNotFound ? (
        <div className="landa-section">
          <div className="landa-container">
            <div className="landa-card p-8 text-center">
              <h1 className="text-2xl font-bold text-foreground mb-2">Location not found</h1>
              <p className="text-muted-foreground mb-6">
                We couldn&apos;t match that location. Try browsing all listings instead.
              </p>
              <Link to={isFlatmatesRoute ? '/flatmates' : '/rooms'}>
                <Button className="landa-btn-primary">Browse all listings</Button>
              </Link>
            </div>
          </div>
        </div>
      ) : (
      <div className="landa-section">
        <div className="landa-container">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
                Find Your Perfect Match
              </h1>
              <p className="text-muted-foreground">
                Browse active listings in Malta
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
          <AdFilters
            lockedType={forcedType || undefined}
            selectedLocationId={forcedLocationId || undefined}
            onLocationChange={forcedType ? handleLocationChange : undefined}
          />

          {/* Results */}
          <div className="mt-8">
            {filteredLoading ? (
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
            ) : filteredAds.length === 0 ? (
              <div className="text-center py-16 landa-card">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                  <Search className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-2">No results found</h3>
                <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                  No results found. Try adjusting your filters.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  {searchParams.toString().length > 0 && (
                    <Button
                      variant="outline"
                      className="w-full sm:w-auto"
                      onClick={() => setSearchParams(new URLSearchParams())}
                    >
                      Reset filters
                    </Button>
                  )}
                  {user ? (
                    <Link to="/ads/create" className="w-full sm:w-auto">
                      <Button className="landa-btn-primary w-full sm:w-auto">Post a Free Ad</Button>
                    </Link>
                  ) : (
                    <Link to="/login" className="w-full sm:w-auto">
                      <Button className="landa-btn-primary w-full sm:w-auto">Sign In to Post</Button>
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredAds.map(ad => (
                  <AdCard key={ad.id} ad={ad} />
                ))}
              </div>
            )}

            {!filteredLoading && filteredAds.length > 0 && (
              <div className="mt-8 flex flex-col items-center gap-6">
                {filteredLoadingMore && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                    {[...Array(3)].map((_, i) => (
                      <div key={`more-${i}`} className="landa-card p-5">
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
                )}
                {filteredHasMore && (
                  <Button
                    onClick={filteredLoadMore}
                    disabled={filteredLoadingMore}
                    className="landa-btn-primary w-full sm:w-auto"
                  >
                    {filteredLoadingMore ? 'Loading...' : 'Load more'}
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      )}
    </Layout>
  );
}
