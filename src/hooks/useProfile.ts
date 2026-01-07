import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Profile, PublicProfile, Language, Ad } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface ProfileWithDetails extends PublicProfile {
  languages?: Language[];
  activeAds?: Ad[];
}

/**
 * Hook for fetching a user's public profile
 */
export function usePublicProfile(userId: string | undefined) {
  const [profile, setProfile] = useState<ProfileWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (!userId) {
      setProfile(null);
      setLoading(false);
      return;
    }

    const fetchProfile = async () => {
      setLoading(true);
      try {
        // Fetch profile
        const { data: profileData, error } = await supabase
          .from('profiles_public')
          .select('id, full_name, bio, avatar_url, created_at')
          .eq('id', userId)
          .maybeSingle();

        if (error) {
          console.warn('Public profile unavailable:', error);
          toast({
            title: 'Profile data unavailable',
            description: 'Public profile info is not accessible yet. Showing limited details.',
            variant: 'destructive',
          });
        }

        // Fetch user's languages
        const { data: langData } = await supabase
          .from('user_languages')
          .select('language:languages(*)')
          .eq('user_id', userId);

        // Fetch user's active ads
        const { data: adsData } = await supabase
          .from('ads')
          .select(`
            *,
            location:malta_locations(*)
          `)
          .eq('user_id', userId)
          .eq('status', 'active')
          .order('created_at', { ascending: false });

        if (!profileData && !error) {
          setProfile(null);
          return;
        }

        const fallbackProfile = {
          id: userId,
          full_name: 'User',
          bio: null,
          avatar_url: null,
          created_at: new Date(0).toISOString(),
        };

        setProfile({
          ...(profileData || fallbackProfile),
          languages: langData?.map(l => l.language).filter(Boolean) as Language[] || [],
          activeAds: adsData || [],
        } as ProfileWithDetails);
      } catch (error) {
        console.error('Error fetching profile:', error);
        toast({
          title: 'Error',
          description: 'Failed to load profile.',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [userId, toast]);

  return { profile, loading };
}

/**
 * Hook for managing the current user's profile
 */
export function useMyProfile() {
  const { user, profile, refreshProfile } = useAuth();
  const [languages, setLanguages] = useState<Language[]>([]);
  const [allLanguages, setAllLanguages] = useState<Language[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  // Fetch user's selected languages and all available languages
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const fetchLanguages = async () => {
      const [userLangs, allLangs] = await Promise.all([
        supabase
          .from('user_languages')
          .select('language:languages(*)')
          .eq('user_id', user.id),
        supabase
          .from('languages')
          .select('*')
          .order('name'),
      ]);

      if (userLangs.data) {
        setLanguages(userLangs.data.map(l => l.language).filter(Boolean) as Language[]);
      }
      if (allLangs.data) {
        setAllLanguages(allLangs.data);
      }
      setLoading(false);
    };

    fetchLanguages();
  }, [user]);

  /**
   * Update profile fields
   */
  const updateProfile = async (updates: {
    full_name?: string;
    bio?: string;
    whatsapp_number?: string;
  }): Promise<boolean> => {
    if (!user) return false;

    // Validate inputs
    if (updates.full_name !== undefined) {
      const name = updates.full_name.trim();
      if (!name) {
        toast({ title: 'Error', description: 'Name cannot be empty.', variant: 'destructive' });
        return false;
      }
      if (name.length > 100) {
        toast({ title: 'Error', description: 'Name is too long (max 100 characters).', variant: 'destructive' });
        return false;
      }
      updates.full_name = name;
    }

    if (updates.bio !== undefined) {
      const bio = updates.bio.trim();
      if (bio.length > 500) {
        toast({ title: 'Error', description: 'Bio is too long (max 500 characters).', variant: 'destructive' });
        return false;
      }
      updates.bio = bio || null;
    }

    if (updates.whatsapp_number !== undefined) {
      const phone = updates.whatsapp_number.trim();
      if (phone && !/^\+?[0-9]{8,15}$/.test(phone.replace(/\s/g, ''))) {
        toast({ title: 'Error', description: 'Please enter a valid phone number.', variant: 'destructive' });
        return false;
      }
      updates.whatsapp_number = phone || null;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id);

      if (error) throw error;

      await refreshProfile();
      toast({ title: 'Profile updated', description: 'Your changes have been saved.' });
      return true;
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to update profile.',
        variant: 'destructive',
      });
      return false;
    } finally {
      setSaving(false);
    }
  };

  /**
   * Update user's languages
   */
  const updateLanguages = async (languageIds: string[]): Promise<boolean> => {
    if (!user) return false;

    setSaving(true);
    try {
      // Delete existing languages
      await supabase
        .from('user_languages')
        .delete()
        .eq('user_id', user.id);

      // Insert new languages
      if (languageIds.length > 0) {
        const { error } = await supabase
          .from('user_languages')
          .insert(languageIds.map(langId => ({
            user_id: user.id,
            language_id: langId,
          })));

        if (error) throw error;
      }

      // Refresh languages list
      const { data } = await supabase
        .from('user_languages')
        .select('language:languages(*)')
        .eq('user_id', user.id);

      if (data) {
        setLanguages(data.map(l => l.language).filter(Boolean) as Language[]);
      }

      toast({ title: 'Languages updated', description: 'Your language preferences have been saved.' });
      return true;
    } catch (error: any) {
      console.error('Error updating languages:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to update languages.',
        variant: 'destructive',
      });
      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    profile,
    languages,
    allLanguages,
    loading,
    saving,
    updateProfile,
    updateLanguages,
  };
}
