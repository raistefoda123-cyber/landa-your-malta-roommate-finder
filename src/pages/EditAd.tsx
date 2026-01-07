import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { z } from 'zod';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { useAd, useLocationsAndLanguages } from '@/hooks/useAds';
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

export default function EditAd() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, isLoading: authLoading } = useAuth();
  const { ad, loading: adLoading } = useAd(id);
  const { locations, languages, loading: dataLoading } = useLocationsAndLanguages();
  const { toast } = useToast();
  
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<Partial<AdFormData>>({});
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [initialized, setInitialized] = useState(false);

  // Initialize form with ad data
  useEffect(() => {
    if (ad && !initialized) {
      setFormData({
        title: ad.title,
        description: ad.description,
        ad_type: ad.ad_type,
        location_id: ad.location_id,
        budget_min: ad.budget_min,
        budget_max: ad.budget_max,
        bedrooms: ad.bedrooms,
        bathrooms: ad.bathrooms,
        whatsapp_visible: ad.whatsapp_visible,
        whatsapp_number: profile?.whatsapp_number || '',
        language_ids: ad.languages?.map(l => l.id) || [],
      });
      setImageUrls(ad.images?.map(img => img.url) || []);
      setInitialized(true);
    }
  }, [ad, initialized, profile]);

  // Check ownership
  useEffect(() => {
    if (!adLoading && ad && user && ad.user_id !== user.id) {
      toast({
        title: 'Unauthorized',
        description: "You can only edit your own ads.",
        variant: 'destructive',
      });
      navigate('/ads');
    }
  }, [ad, user, adLoading, navigate, toast]);

  // Redirect if not logged in
  if (!authLoading && !user) {
    navigate('/auth');
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    
    const result = adSchema.safeParse(formData);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach(err => {
        if (err.path[0]) {
          fieldErrors[err.path[0].toString()] = err.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    if (!id) {
      toast({
        title: 'Error',
        description: 'Missing ad ID. Please refresh and try again.',
        variant: 'destructive',
      });
      return;
    }

    setSubmitting(true);
    
    try {
      // Update profile WhatsApp if visible and different
      if (result.data.whatsapp_visible && result.data.whatsapp_number) {
        const trimmedNumber = result.data.whatsapp_number.trim();
        if (trimmedNumber !== profile?.whatsapp_number) {
          await supabase
            .from('profiles')
            .update({ whatsapp_number: trimmedNumber })
          .eq('id', user!.id);
        }
      }

      const updatePayload = {
        title: result.data.title.trim(),
        description: result.data.description.trim(),
        ad_type: result.data.ad_type as AdType,
        location_id: result.data.location_id,
        budget_min: result.data.budget_min,
        budget_max: result.data.budget_max,
        bedrooms: result.data.bedrooms,
        bathrooms: result.data.bathrooms,
        whatsapp_visible: result.data.whatsapp_visible,
      };

      // Update the ad
      const { error: adError } = await supabase
        .from('ads')
        .update(updatePayload)
        .eq('id', id);

      if (adError) throw new Error(`Update failed: ${adError.message}`);

      // Update languages - delete existing and insert new
      const { error: deleteLangError } = await supabase.from('ad_languages').delete().eq('ad_id', id);
      if (deleteLangError) throw new Error(`Failed to update languages: ${deleteLangError.message}`);
      
      if (result.data.language_ids.length > 0) {
        const { error: langError } = await supabase
          .from('ad_languages')
          .insert(
            result.data.language_ids.map(langId => ({
              ad_id: id!,
              language_id: langId,
            }))
          );

        if (langError) throw new Error(`Failed to update languages: ${langError.message}`);
      }

      // Update images - delete existing and insert new
      const { error: deleteImgError } = await supabase.from('ad_images').delete().eq('ad_id', id);
      if (deleteImgError) throw new Error(`Failed to update images: ${deleteImgError.message}`);
      
      if (imageUrls.length > 0) {
        const { error: imageError } = await supabase
          .from('ad_images')
          .insert(
            imageUrls.map((url, index) => ({
              ad_id: id!,
              url,
              is_primary: index === 0,
            }))
          );

        if (imageError) throw new Error(`Failed to update images: ${imageError.message}`);
      }

      toast({
        title: 'Ad updated!',
        description: 'Your changes have been saved.',
      });

      navigate(`/ads/${id}`);
    } catch (error: any) {
      console.error('Error updating ad:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to update ad. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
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

  const isLoading = authLoading || adLoading || dataLoading || !initialized;

  if (isLoading) {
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

  if (!ad) {
    return (
      <Layout>
        <div className="landa-section">
          <div className="landa-container max-w-2xl text-center py-16">
            <h1 className="text-2xl font-bold text-foreground mb-4">Ad Not Found</h1>
            <Link to="/ads">
              <Button className="landa-btn-primary">Browse Listings</Button>
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="landa-section">
        <div className="landa-container max-w-2xl">
          <Link to={`/ads/${id}`} className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to ad
          </Link>

          <div className="landa-card p-6 md:p-8">
            <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
              Edit Your Ad
            </h1>
            <p className="text-muted-foreground mb-8">
              Update your listing details below.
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
                  <Label>Photos</Label>
                  <ImageUpload
                    userId={user.id}
                    adId={id}
                    images={imageUrls}
                    onImagesChange={setImageUrls}
                    maxImages={6}
                  />
                </div>
              )}

              {/* Title */}
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="e.g., Looking for a quiet flatmate in Sliema"
                  value={formData.title || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className={errors.title ? 'border-destructive' : ''}
                  maxLength={100}
                />
                {errors.title && <p className="text-sm text-destructive">{errors.title}</p>}
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe what you're looking for..."
                  value={formData.description || ''}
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
              <WhatsAppField
                whatsappVisible={formData.whatsapp_visible || false}
                whatsappNumber={formData.whatsapp_number || ''}
                profileWhatsApp={profile?.whatsapp_number}
                onVisibilityChange={(visible) => setFormData(prev => ({ ...prev, whatsapp_visible: visible }))}
                onNumberChange={(number) => setFormData(prev => ({ ...prev, whatsapp_number: number }))}
                error={errors.whatsapp_number}
              />

              {/* Submit */}
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(`/ads/${id}`)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="landa-btn-primary flex-1"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Layout>
  );
}
