import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { useLocationsAndLanguages } from '@/hooks/useAds';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { AdType } from '@/lib/types';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ImageUpload } from '@/components/ads/ImageUpload';
import { WhatsAppField } from '@/components/ads/WhatsAppField';
import { RoomDetailsFields } from '@/components/ads/RoomDetailsFields';

const adSchema = z.object({
  title: z.string().min(10, 'Title must be at least 10 characters').max(100, 'Title must be less than 100 characters'),
  description: z.string().min(50, 'Description must be at least 50 characters').max(2000, 'Description must be less than 2000 characters'),
  ad_type: z.enum(['looking_for_flatmate', 'offering_room']),
  location_id: z.string().uuid('Please select a location'),
  budget_min: z.number().min(0, 'Budget must be positive').max(10000, 'Budget must be less than €10,000'),
  budget_max: z.number().min(0, 'Budget must be positive').max(10000, 'Budget must be less than €10,000'),
  bedrooms: z.number().min(0).max(20).nullable(),
  bathrooms: z.number().min(0).max(10).nullable(),
  whatsapp_visible: z.boolean(),
  whatsapp_number: z.string().optional(),
  language_ids: z.array(z.string()).min(1, 'Select at least one language'),
}).refine(data => data.budget_max >= data.budget_min, {
  message: 'Maximum budget must be greater than minimum',
  path: ['budget_max'],
}).refine(data => !data.whatsapp_visible || (data.whatsapp_number && data.whatsapp_number.trim().length > 0), {
  message: 'Please enter a WhatsApp number',
  path: ['whatsapp_number'],
});

type AdFormData = z.infer<typeof adSchema>;

export default function CreateAd() {
  const navigate = useNavigate();
  const { user, profile, isLoading: authLoading } = useAuth();
  const { locations, languages, loading: dataLoading } = useLocationsAndLanguages();
  const { toast } = useToast();
  
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [createdAdId, setCreatedAdId] = useState<string | null>(null);
  const submittingRef = useRef(false);
  
  const [formData, setFormData] = useState<Partial<AdFormData>>({
    title: '',
    description: '',
    ad_type: 'looking_for_flatmate',
    location_id: '',
    budget_min: 300,
    budget_max: 600,
    bedrooms: null,
    bathrooms: null,
    whatsapp_visible: false,
    whatsapp_number: '',
    language_ids: [],
  });

  // Pre-fill WhatsApp from profile
  useEffect(() => {
    if (profile?.whatsapp_number && !formData.whatsapp_number) {
      setFormData(prev => ({ ...prev, whatsapp_number: profile.whatsapp_number || '' }));
    }
  }, [profile]);

  // Redirect if not logged in
  if (!authLoading && !user) {
    navigate('/login', { state: { from: '/ads/create' } });
    return null;
  }

  const getUploadErrorMessage = (error: any) => {
    return error?.message || 'Image upload failed.';
  };

  const getFriendlyErrorMessage = (error: any) => {
    const message = error?.message || '';
    // Surface the daily limit message from the DB trigger without exposing internals.
    if (message.includes('Daily ad limit reached')) {
      return 'Daily ad limit reached. Please try again tomorrow.';
    }
    return 'Something went wrong. Please try again.';
  };

  const generateUploadId = () => {
    if (typeof crypto === 'undefined' || !('randomUUID' in crypto)) {
      throw new Error('Secure upload IDs are not supported in this browser.');
    }
    return crypto.randomUUID();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    if (submittingRef.current) return;
    submittingRef.current = true;
    
    // Validate
    const result = adSchema.safeParse(formData);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach(err => {
        if (err.path[0]) {
          fieldErrors[err.path[0].toString()] = err.message;
        }
      });
      setErrors(fieldErrors);
      submittingRef.current = false;
      return;
    }

    setSubmitting(true);
    
    try {
      const trimmedWhatsapp = result.data.whatsapp_visible
        ? (result.data.whatsapp_number || '').trim()
        : '';
      const whatsappNumber = trimmedWhatsapp.length > 0 ? trimmedWhatsapp : null;

      const adPayload = {
        user_id: user!.id,
        title: result.data.title.trim(),
        description: result.data.description.trim(),
        ad_type: result.data.ad_type as AdType,
        location_id: result.data.location_id,
        budget_min: result.data.budget_min,
        budget_max: result.data.budget_max,
        bedrooms: result.data.bedrooms,
        bathrooms: result.data.bathrooms,
        whatsapp_visible: result.data.whatsapp_visible,
        whatsapp_number: whatsappNumber,
      };

      let adId = createdAdId;
      if (adId) {
        const { error: updateError } = await supabase
          .from('ads')
          .update(adPayload)
          .eq('id', adId);

        if (updateError) {
          throw new Error(`Update failed: ${updateError.message}`);
        }
      } else {
        const { data: ad, error: adError } = await supabase
          .from('ads')
          .insert(adPayload)
          .select()
          .single();

        if (adError) throw adError;
        adId = ad.id;
        setCreatedAdId(adId);
      }
      if (!adId) {
        throw new Error('Missing ad ID. Please try again.');
      }

      if (pendingFiles.length > 0) {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        const sessionUserId = sessionData?.session?.user?.id ?? null;

        if (import.meta.env.DEV) {
          console.log('[CreateAd] user.id', user?.id ?? null);
          console.log('[CreateAd] ad.id', adId);
          console.log('[CreateAd] session', Boolean(sessionData?.session), sessionUserId, sessionError || null);
        }

        if (sessionError) {
          throw new Error(`Session error: ${sessionError.message}`);
        }
        if (!sessionData?.session) {
          throw new Error('No active session. Please sign in again.');
        }
        if (sessionUserId !== user!.id) {
          throw new Error('Session user mismatch. Please sign in again.');
        }

        const { data: adRow, error: adRowError } = await supabase
          .from('ads')
          .select('id,user_id')
          .eq('id', adId)
          .single();

        if (import.meta.env.DEV) {
          console.log('[CreateAd] ad readback', adRow || null, adRowError || null);
        }

        if (adRowError || !adRow) {
          throw new Error('Ad not visible after creation. Please try again.');
        }
        if (adRow.user_id !== user!.id) {
          throw new Error('Ad ownership mismatch. Please contact support.');
        }
      }

      let uploadedUrls: string[] = [];
      if (pendingFiles.length > 0) {
        const uploadedFileNames: string[] = [];
        try {
          for (const file of pendingFiles) {
            const fileExt = file.name.split('.').pop() || 'jpg';
            const fileName = `${user!.id}/${adId}/${generateUploadId()}.${fileExt}`;

            const { error: uploadError } = await supabase.storage
              .from('ad-images')
              .upload(fileName, file);

            if (uploadError) throw uploadError;
            uploadedFileNames.push(fileName);

            const { data: { publicUrl } } = supabase.storage
              .from('ad-images')
              .getPublicUrl(fileName);

            uploadedUrls.push(publicUrl);
          }
        } catch (uploadError: any) {
          if (uploadedFileNames.length > 0) {
            await supabase.storage.from('ad-images').remove(uploadedFileNames);
          }
          throw new Error(getUploadErrorMessage(uploadError));
        }
      }

      // Add languages
      const { error: deleteLangError } = await supabase
        .from('ad_languages')
        .delete()
        .eq('ad_id', adId);
      if (deleteLangError) throw deleteLangError;

      if (result.data.language_ids.length > 0) {
        const { error: langError } = await supabase
          .from('ad_languages')
          .insert(
            result.data.language_ids.map(langId => ({
              ad_id: adId,
              language_id: langId,
            }))
          );

        if (langError) throw langError;
      }

      // Add images
      const allUrls = [...imageUrls, ...uploadedUrls];
      const { error: deleteImgError } = await supabase
        .from('ad_images')
        .delete()
        .eq('ad_id', adId);
      if (deleteImgError) throw deleteImgError;

      if (allUrls.length > 0) {
        const { error: imageError } = await supabase
          .from('ad_images')
          .insert(
            allUrls.map((url, index) => ({
              ad_id: adId,
              url,
              is_primary: index === 0,
            }))
          );

        if (imageError) throw imageError;
      }

      setPendingFiles([]);
      toast({
        title: 'Ad published!',
        description: 'Your ad is now live and will be visible for 15 days.',
      });

      navigate(`/ads/${adId}`);
    } catch (error: any) {
      console.error('Error creating ad:', error);
      toast({
        title: 'Error',
        description: getFriendlyErrorMessage(error),
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
      submittingRef.current = false;
    }
  };

  const toggleLanguage = (langId: string) => {
    setFormData(prev => ({
      ...prev,
      language_ids: prev.language_ids?.includes(langId)
        ? prev.language_ids.filter(id => id !== langId)
        : [...(prev.language_ids || []), langId],
    }));
  };

  if (authLoading || dataLoading) {
    return (
      <Layout>
        <div className="landa-section">
          <div className="landa-container max-w-2xl flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="landa-section">
        <div className="landa-container max-w-2xl">
          {/* Back button */}
          <Link to="/ads" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to listings
          </Link>

          <div className="landa-card p-6 md:p-8">
            <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
              Create Your Listing
            </h1>
            <p className="text-muted-foreground mb-2">
              Your ad will be visible for 15 days. You can refresh or edit it anytime.
            </p>
            <p className="text-sm text-primary mb-8">
              ✓ It's free • ✓ Takes 2 minutes • ✓ Reach real people
            </p>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Ad Type */}
              <div className="space-y-2">
                <Label htmlFor="ad_type">What are you looking for?</Label>
                <Select
                  value={formData.ad_type}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, ad_type: value as AdType }))}
                >
                  <SelectTrigger id="ad_type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="looking_for_flatmate">I'm looking for a room</SelectItem>
                    <SelectItem value="offering_room">I have a room to offer</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Photos */}
              {user && (
                <div className="space-y-2">
                  <Label>Photos (optional but recommended)</Label>
                  <ImageUpload
                    userId={user.id}
                    adId={undefined}
                    images={imageUrls}
                    onImagesChange={setImageUrls}
                    pendingFiles={pendingFiles}
                    onPendingFilesChange={setPendingFiles}
                    maxImages={6}
                  />
                </div>
              )}

              {/* Title */}
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="e.g., Quiet professional looking for room in Sliema"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className={errors.title ? 'border-destructive' : ''}
                  maxLength={100}
                />
                <p className="text-xs text-muted-foreground">Keep it short and descriptive — this is the first thing people see</p>
                {errors.title && <p className="text-sm text-destructive">{errors.title}</p>}
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Tell people about yourself, what you're looking for, your ideal move-in date, and any preferences (quiet hours, pets, etc.)"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className={`min-h-[150px] ${errors.description ? 'border-destructive' : ''}`}
                  maxLength={2000}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  {errors.description ? (
                    <p className="text-destructive">{errors.description}</p>
                  ) : (
                    <span>Minimum 50 characters</span>
                  )}
                  <span>{formData.description?.length || 0}/2000</span>
                </div>
              </div>

              {/* Room Details (bedrooms/bathrooms) */}
              <RoomDetailsFields
                bedrooms={formData.bedrooms ?? null}
                bathrooms={formData.bathrooms ?? null}
                onBedroomsChange={(val) => setFormData(prev => ({ ...prev, bedrooms: val }))}
                onBathroomsChange={(val) => setFormData(prev => ({ ...prev, bathrooms: val }))}
                adType={formData.ad_type || 'looking_for_flatmate'}
              />

              {/* Location */}
              <div className="space-y-2">
                <Label htmlFor="location">Location in Malta</Label>
                <Select
                  value={formData.location_id}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, location_id: value }))}
                >
                  <SelectTrigger id="location" className={errors.location_id ? 'border-destructive' : ''}>
                    <SelectValue placeholder="Select a location" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map(loc => (
                      <SelectItem key={loc.id} value={loc.id}>
                        {loc.name} ({loc.region})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.location_id && <p className="text-sm text-destructive">{errors.location_id}</p>}
              </div>

              {/* Budget Range */}
              <div className="space-y-2">
                <Label>Monthly Budget (€)</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Input
                      type="number"
                      placeholder="Min"
                      value={formData.budget_min || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, budget_min: parseInt(e.target.value) || 0 }))}
                      className={errors.budget_min ? 'border-destructive' : ''}
                      min={0}
                      max={10000}
                    />
                    {errors.budget_min && <p className="text-sm text-destructive mt-1">{errors.budget_min}</p>}
                  </div>
                  <div>
                    <Input
                      type="number"
                      placeholder="Max"
                      value={formData.budget_max || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, budget_max: parseInt(e.target.value) || 0 }))}
                      className={errors.budget_max ? 'border-destructive' : ''}
                      min={0}
                      max={10000}
                    />
                    {errors.budget_max && <p className="text-sm text-destructive mt-1">{errors.budget_max}</p>}
                  </div>
                </div>
              </div>

              {/* Languages */}
              <div className="space-y-2">
                <Label>Languages spoken</Label>
                <div className="flex flex-wrap gap-2">
                  {languages.map(lang => (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => toggleLanguage(lang.id)}
                      className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                        formData.language_ids?.includes(lang.id)
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background border-border hover:border-primary/50'
                      }`}
                    >
                      {lang.name}
                    </button>
                  ))}
                </div>
                {errors.language_ids && <p className="text-sm text-destructive">{errors.language_ids}</p>}
              </div>

              {/* WhatsApp */}
              <div className="space-y-2">
                <WhatsAppField
                  whatsappVisible={formData.whatsapp_visible || false}
                  whatsappNumber={formData.whatsapp_number || ''}
                  profileWhatsApp={profile?.whatsapp_number}
                  onVisibilityChange={(visible) => setFormData(prev => ({ ...prev, whatsapp_visible: visible }))}
                  onNumberChange={(number) => setFormData(prev => ({ ...prev, whatsapp_number: number }))}
                  error={errors.whatsapp_number}
                />
                <p className="text-xs text-muted-foreground">
                  Note: These contact buttons show to other users only. You won't see them on your own listing.
                </p>
              </div>

              {/* Submit */}
              <Button
                type="submit"
                disabled={submitting}
                className="landa-btn-primary w-full py-6 text-lg"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Publishing...
                  </>
                ) : (
                  'Publish Ad'
                )}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </Layout>
  );
}
