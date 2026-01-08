import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { ImagePlus, X, Loader2, AlertCircle } from 'lucide-react';

interface ImageUploadProps {
  userId: string;
  adId?: string;
  images: string[];
  onImagesChange: (images: string[]) => void;
  pendingFiles?: File[];
  onPendingFilesChange?: (files: File[]) => void;
  maxImages?: number;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function ImageUpload({
  userId,
  adId,
  images,
  onImagesChange,
  pendingFiles,
  onPendingFilesChange,
  maxImages = 6,
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [pendingPreviewUrls, setPendingPreviewUrls] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const stagedFiles = pendingFiles ?? [];
  const generateId = () => {
    if (typeof crypto === 'undefined' || !('randomUUID' in crypto)) {
      throw new Error('Secure upload IDs are not supported in this browser.');
    }
    return crypto.randomUUID();
  };
  const getUploadErrorMessage = (error: any) => {
    return error?.message || 'Image upload failed.';
  };

  useEffect(() => {
    if (!pendingFiles || pendingFiles.length === 0) {
      setPendingPreviewUrls([]);
      return;
    }
    const urls = pendingFiles.map((file) => URL.createObjectURL(file));
    setPendingPreviewUrls(urls);
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [pendingFiles]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remainingSlots = maxImages - (images.length + stagedFiles.length);
    if (remainingSlots <= 0) {
      toast({
        title: 'Maximum images reached',
        description: `You can upload up to ${maxImages} photos.`,
        variant: 'destructive',
      });
      return;
    }

    const filesToUpload = Array.from(files).slice(0, remainingSlots);
    
    // Validate files
    for (const file of filesToUpload) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast({
          title: 'Invalid file type',
          description: 'Please upload JPEG, PNG, or WebP images only.',
          variant: 'destructive',
        });
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        toast({
          title: 'File too large',
          description: 'Each image must be under 5MB.',
          variant: 'destructive',
        });
        return;
      }
    }

    setUploading(true);
    const newUrls: string[] = [];

    try {
      if (!adId) {
        if (!onPendingFilesChange) {
          throw new Error('Pending file handler is required for new ads.');
        }
        onPendingFilesChange([...stagedFiles, ...filesToUpload]);
        toast({
          title: 'Photos added',
          description: `${filesToUpload.length} photo${filesToUpload.length > 1 ? 's' : ''} ready to upload.`,
        });
      } else {
        if (!userId) {
          return;
        }
        for (const file of filesToUpload) {
          const fileExt = file.name.split('.').pop() || 'jpg';
          const fileName = `${userId}/${adId}/${generateId()}.${fileExt}`;

          const { error: uploadError } = await supabase.storage
            .from('ad-images')
            .upload(fileName, file);

          if (uploadError) throw uploadError;

          const { data: { publicUrl } } = supabase.storage
            .from('ad-images')
            .getPublicUrl(fileName);

          newUrls.push(publicUrl);
        }

        onImagesChange([...images, ...newUrls]);
        toast({
          title: 'Photos uploaded',
          description: `${newUrls.length} photo${newUrls.length > 1 ? 's' : ''} added successfully.`,
        });
      }
    } catch (error: any) {
      console.error('Upload error:', error);
      toast({
        title: 'Upload failed',
        description: getUploadErrorMessage(error),
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const removeImage = (index: number) => {
    if (images.length === 0 && stagedFiles.length === 0) {
      return;
    }
    if (index < images.length) {
      const newImages = images.filter((_, i) => i !== index);
      onImagesChange(newImages);
      return;
    }

    if (!onPendingFilesChange) return;
    const pendingIndex = index - images.length;
    const newPending = stagedFiles.filter((_, i) => i !== pendingIndex);
    onPendingFilesChange(newPending);
  };

  return (
    <div className="space-y-3">
      {/* Image preview grid */}
      {(images.length > 0 || pendingPreviewUrls.length > 0) && (
        <div className="grid grid-cols-3 gap-3">
          {[...images, ...pendingPreviewUrls].map((url, index) => (
            <div key={`${url}-${index}`} className="relative aspect-square rounded-lg overflow-hidden bg-muted group">
              <img
                src={url}
                alt={`Upload ${index + 1}`}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => removeImage(index)}
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/80"
                aria-label="Remove image"
              >
                <X className="w-4 h-4" />
              </button>
              {index === 0 && (
                <span className="absolute bottom-2 left-2 px-2 py-1 bg-black/60 text-white text-xs rounded">
                  Cover
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Upload button */}
      {(images.length + stagedFiles.length) < maxImages && (
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleFileSelect}
            className="hidden"
            disabled={uploading}
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="w-full border-dashed h-24 flex-col gap-2"
          >
            {uploading ? (
              <>
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="text-sm">Uploading...</span>
              </>
            ) : (
              <>
                <ImagePlus className="w-6 h-6" />
                <span className="text-sm">
                  Add photos ({images.length}/{maxImages})
                </span>
              </>
            )}
          </Button>
        </div>
      )}

      {/* Help text */}
      <div className="flex items-start gap-2 text-xs text-muted-foreground">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          Photos help your listing stand out. Add up to {maxImages} photos (JPEG, PNG, or WebP, max 5MB each). 
          The first photo will be your cover image.
        </p>
      </div>
    </div>
  );
}
