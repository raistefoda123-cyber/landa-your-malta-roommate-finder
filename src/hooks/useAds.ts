import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { callFunction } from '@/lib/functionsClient';
import { Ad, Language, MaltaLocation } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

interface UseAdsOptions {
  userId?: string;
  includeArchived?: boolean;
  limit?: number;
  pageSize?: number;
  forcedType?: 'looking_for_flatmate' | 'offering_room' | null;
  forcedLocationId?: string | null;
}

interface AdsFilters {
  search: string | null;
  type: string | null;
  location: string | null;
  minBudget: number | null;
  maxBudget: number | null;
  languages: string[];
}

export function useAds(options: UseAdsOptions = {}) {
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  // Pagination is opt-in; when pageSize is set we use range() + loadMore().
  const pageSize = options.pageSize;

  const buildQuery = useCallback(() => {
    let query = supabase
      .from('ads')
      .select(`
          *,
          location:malta_locations(*)
        `)
      .order('is_featured', { ascending: false })
      .order('is_priority', { ascending: false })
      .order('created_at', { ascending: false });

    // Filter by user if provided
    if (options.userId) {
      query = query.eq('user_id', options.userId);
    }

    // Filter by status
    if (!options.includeArchived && !options.userId) {
      query = query.eq('status', 'active');
    }

    // Apply search params filters
    const type = options.forcedType || searchParams.get('type');
    if (type && type !== 'all' && (type === 'looking_for_flatmate' || type === 'offering_room')) {
      query = query.eq('ad_type', type);
    }

    const location = options.forcedLocationId || searchParams.get('location');
    if (location && location !== 'all') {
      query = query.eq('location_id', location);
    }

    const minBudget = searchParams.get('minBudget');
    if (minBudget) {
      query = query.gte('budget_max', parseInt(minBudget));
    }

    const maxBudget = searchParams.get('maxBudget');
    if (maxBudget) {
      query = query.lte('budget_min', parseInt(maxBudget));
    }

    const search = searchParams.get('search');
    if (search) {
      query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
    }

    return query;
  }, [options.userId, options.includeArchived, options.forcedType, options.forcedLocationId, searchParams]);

  const enrichAds = useCallback(async (data: Ad[]) => {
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
          languages: langResult.data?.map(l => l.language).filter(Boolean) || [],
          images: imageResult.data || [],
        } as Ad;
      })
    );

    return adsWithDetails;
  }, [toast]);

  const fetchAds = useCallback(async (reset = false) => {
    setLoading(true);

    try {
      let query = buildQuery();

      if (pageSize) {
        query = query.range(0, pageSize - 1);
      } else if (options.limit) {
        query = query.limit(options.limit);
      }

      const { data, error } = await query;

      if (error) throw error;

      if (data) {
        const adsWithDetails = await enrichAds(data as Ad[]);
        setAds(adsWithDetails);
        if (pageSize) {
          setHasMore(data.length === pageSize);
          setPage(0);
        }
      } else {
        setAds([]);
      }
    } catch (error) {
      console.error('Error fetching ads:', error);
      toast({
        title: 'Error',
        description: 'Something went wrong. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      if (reset) {
        setLoadingMore(false);
      }
    }
  }, [buildQuery, enrichAds, options.limit, pageSize, toast]);

  const loadMore = useCallback(async () => {
    if (!pageSize || loadingMore || loading || !hasMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);

    try {
      let query = buildQuery();
      const from = nextPage * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);

      const { data, error } = await query;
      if (error) throw error;

      if (data && data.length > 0) {
        const adsWithDetails = await enrichAds(data as Ad[]);
        setAds((prev) => [...prev, ...adsWithDetails]);
      }

      const receivedCount = data?.length || 0;
      setHasMore(receivedCount === pageSize);
      setPage(nextPage);
    } catch (error) {
      console.error('Error fetching more ads:', error);
      toast({
        title: 'Error',
        description: 'Something went wrong. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoadingMore(false);
    }
  }, [buildQuery, enrichAds, hasMore, loading, loadingMore, page, pageSize, toast]);

  useEffect(() => {
    // Reset pagination on filter/search changes by refetching page 1.
    fetchAds(true);
  }, [fetchAds]);

  return { ads, loading, loadingMore, hasMore, loadMore, refetch: fetchAds };
}

export function useAd(adId: string | undefined) {
  const [ad, setAd] = useState<Ad | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (!adId) {
      setLoading(false);
      return;
    }

    const fetchAd = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('ads')
          .select(`
            *,
            location:malta_locations(*)
          `)
          .eq('id', adId)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          const { data: profileData, error: profileError } = await supabase
            .from('profiles_public')
            .select('id, full_name, bio, avatar_url, created_at')
            .eq('id', data.user_id)
            .maybeSingle();
          if (profileError) {
            console.warn('Public profile unavailable:', profileError);
            toast({
              title: 'Profile data unavailable',
              description: 'Public profile info is not accessible yet. Showing limited details.',
              variant: 'destructive',
            });
          }
          const fallbackProfile = {
            id: data.user_id,
            full_name: 'User',
            bio: null,
            avatar_url: null,
            created_at: new Date(0).toISOString(),
          };

          // Fetch languages
          const { data: langData } = await supabase
            .from('ad_languages')
            .select('language:languages(*)')
            .eq('ad_id', data.id);

          // Fetch images
          const { data: imageData } = await supabase
            .from('ad_images')
            .select('*')
            .eq('ad_id', data.id)
            .order('is_primary', { ascending: false });

          setAd({
            ...data,
            profile: profileData || fallbackProfile,
            languages: langData?.map(l => l.language).filter(Boolean) || [],
            images: imageData || [],
          } as Ad);
        }
      } catch (error) {
        console.error('Error fetching ad:', error);
        toast({
          title: 'Error',
          description: 'Failed to load ad details.',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchAd();
  }, [adId, toast]);

  return { ad, loading };
}

export function useAdMutations() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const refreshAd = async (adId: string) => {
    setLoading(true);
    try {
      const { error } = await supabase.rpc('refresh_ad', { _ad_id: adId });
      if (error) throw error;
      toast({
        title: 'Ad refreshed',
        description: 'Your ad is now active for another 15 days.',
      });
      return true;
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to refresh ad.',
        variant: 'destructive',
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  const archiveAd = async (adId: string) => {
    setLoading(true);
    try {
      const { error } = await supabase.rpc('archive_ad', { _ad_id: adId });
      if (error) throw error;
      toast({
        title: 'Ad archived',
        description: 'Your ad has been moved to archive.',
      });
      return true;
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to archive ad.',
        variant: 'destructive',
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  const deleteAd = async (adId: string) => {
    setLoading(true);
    try {
      if (!user) {
        throw new Error('You must be logged in to delete an ad.');
      }

      const { error } = await callFunction<{ ok: boolean; error?: string }>('ads-delete', { adId });
      if (error) {
        console.error('[deleteAd] ads-delete error', error);
        throw new Error(error);
      }

      toast({
        title: 'Ad deleted',
        description: 'Your ad has been permanently deleted.',
      });
      return true;
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete ad.',
        variant: 'destructive',
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  return { refreshAd, archiveAd, deleteAd, loading };
}

export function useLocationsAndLanguages() {
  const [locations, setLocations] = useState<MaltaLocation[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const [locResult, langResult] = await Promise.all([
        supabase.from('malta_locations').select('*').order('name'),
        supabase.from('languages').select('*').order('name'),
      ]);

      if (locResult.data) setLocations(locResult.data);
      if (langResult.data) setLanguages(langResult.data);
      setLoading(false);
    };

    fetchData();
  }, []);

  return { locations, languages, loading };
}
