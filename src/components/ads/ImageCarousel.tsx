import { useState, useCallback, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import useEmblaCarousel from 'embla-carousel-react';

interface ImageCarouselProps {
  images: Array<{ url: string; is_primary?: boolean }>;
  aspectRatio?: 'square' | 'video' | 'fixed';
  showNavigation?: boolean;
  onImageClick?: () => void;
}

export function ImageCarousel({ 
  images, 
  aspectRatio = 'video',
  showNavigation = true,
  onImageClick 
}: ImageCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const scrollPrev = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    emblaApi?.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    emblaApi?.scrollNext();
  }, [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
    return () => {
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
    };
  }, [emblaApi, onSelect]);

  // Sort to put primary image first
  const sortedImages = [...images].sort((a, b) => {
    if (a.is_primary && !b.is_primary) return -1;
    if (!a.is_primary && b.is_primary) return 1;
    return 0;
  });

  const aspectClass = aspectRatio === 'square' ? 'aspect-square' : aspectRatio === 'fixed' ? 'h-48' : 'aspect-video';

  if (sortedImages.length === 0) {
    return (
      <div className={`${aspectClass} bg-muted rounded-lg flex items-center justify-center`}>
        <span className="text-muted-foreground text-sm">No photos</span>
      </div>
    );
  }

  if (sortedImages.length === 1) {
    return (
      <div 
        className={`${aspectClass} rounded-lg overflow-hidden bg-muted`}
        onClick={onImageClick}
      >
        <img
          src={sortedImages[0].url}
          alt="Listing"
          className="w-full h-full object-cover"
          loading="eager"
        />
      </div>
    );
  }

  return (
    <div className={`relative ${aspectClass} rounded-lg overflow-hidden bg-muted group`}>
      <div ref={emblaRef} className="h-full overflow-hidden">
        <div className="flex h-full">
          {sortedImages.map((image, index) => (
            <div
              key={image.url}
              className="flex-[0_0_100%] min-w-0 h-full"
              onClick={onImageClick}
            >
              <img
                src={image.url}
                alt={`Listing photo ${index + 1}`}
                className="w-full h-full object-cover"
                loading={index === 0 ? 'eager' : 'lazy'}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Navigation arrows */}
      {showNavigation && (
        <>
          <button
            onClick={scrollPrev}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 shadow-md flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity hover:bg-white disabled:opacity-50"
            disabled={!canScrollPrev}
            aria-label="Previous image"
          >
            <ChevronLeft className="w-5 h-5 text-foreground" />
          </button>
          <button
            onClick={scrollNext}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 shadow-md flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity hover:bg-white disabled:opacity-50"
            disabled={!canScrollNext}
            aria-label="Next image"
          >
            <ChevronRight className="w-5 h-5 text-foreground" />
          </button>
        </>
      )}

      {/* Dot indicators */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
        {sortedImages.map((_, index) => (
          <button
            key={index}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              emblaApi?.scrollTo(index);
            }}
            className={`w-2.5 h-2.5 md:w-1.5 md:h-1.5 rounded-full transition-all ${
              index === selectedIndex 
                ? 'bg-white w-3' 
                : 'bg-white/60 hover:bg-white/80'
            }`}
            aria-label={`Go to image ${index + 1}`}
          />
        ))}
      </div>

      {/* Image count badge */}
      <div className="absolute top-2 right-2 px-2 py-1 bg-black/60 text-white text-xs rounded">
        {selectedIndex + 1}/{sortedImages.length}
      </div>
    </div>
  );
}
