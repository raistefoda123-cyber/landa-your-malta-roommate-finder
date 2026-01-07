import { useNavigate } from 'react-router-dom';
import { Ad } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { MapPin, Euro, Clock, Star, MessageSquare, Bed, Bath, ImageIcon } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ImageCarousel } from './ImageCarousel';

interface AdCardProps {
  ad: Ad;
}

export function AdCard({ ad }: AdCardProps) {
  const navigate = useNavigate();
  const profileName = ad.profile?.full_name || 'User';

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const isExpiringSoon = () => {
    const expiresAt = new Date(ad.expires_at);
    const now = new Date();
    const daysLeft = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return daysLeft <= 3;
  };

  const handleCardClick = () => {
    navigate(`/ads/${ad.id}`);
  };

  const hasImages = ad.images && ad.images.length > 0;

  return (
    <article 
      className={`${ad.is_featured ? 'landa-card-featured' : 'landa-card'} h-full flex flex-col hover:scale-[1.01] transition-transform cursor-pointer overflow-hidden`}
      onClick={handleCardClick}
    >
      {/* Fixed height image area */}
      <div className="h-48 relative bg-muted" onClick={(e) => e.stopPropagation()}>
        {hasImages ? (
          <ImageCarousel 
            images={ad.images!} 
            aspectRatio="fixed"
            onImageClick={handleCardClick}
          />
        ) : (
          <div 
            className="w-full h-full flex flex-col items-center justify-center text-muted-foreground cursor-pointer"
            onClick={handleCardClick}
          >
            <ImageIcon className="w-10 h-10 mb-2 opacity-40" />
            <span className="text-sm opacity-60">No photos</span>
          </div>
        )}
      </div>

      <div className="p-5 flex flex-col flex-1">
        {/* Header with badges */}
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border-2 border-background shadow-soft">
                <AvatarImage src={ad.profile?.avatar_url || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary font-semibold text-sm">
                {getInitials(profileName)}
                </AvatarFallback>
              </Avatar>
              <div>
              <p className="font-semibold text-foreground text-sm">{profileName}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(ad.created_at), { addSuffix: true })}
                </p>
              </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            {ad.is_featured && (
              <span className="landa-badge-featured">
                <Star className="w-3 h-3 mr-1" />
                Featured
              </span>
            )}
            <span className={`landa-badge ${ad.ad_type === 'offering_room' ? 'landa-badge-teal' : 'bg-accent/10 text-accent'}`}>
              {ad.ad_type === 'offering_room' ? 'Room Available' : 'Looking for Room'}
            </span>
          </div>
        </div>

        {/* Content */}
        <h3 className="font-semibold text-lg text-foreground mb-2 line-clamp-2">
          {ad.title}
        </h3>
        <p className="text-sm text-muted-foreground mb-4 line-clamp-2 flex-1">
          {ad.description}
        </p>

        {/* Meta */}
        <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <MapPin className="w-4 h-4 text-primary" />
            <span>{ad.location?.name}</span>
          </div>
          <div className="flex items-center gap-1">
            <Euro className="w-4 h-4 text-primary" />
            <span>€{ad.budget_min} - €{ad.budget_max}/mo</span>
          </div>
        </div>

        {/* Room details */}
        {(ad.bedrooms !== null || ad.bathrooms !== null) && (
          <div className="flex gap-3 text-sm text-muted-foreground mt-2">
            {ad.bedrooms !== null && (
              <div className="flex items-center gap-1">
                <Bed className="w-4 h-4" />
                <span>{ad.bedrooms}</span>
              </div>
            )}
            {ad.bathrooms !== null && (
              <div className="flex items-center gap-1">
                <Bath className="w-4 h-4" />
                <span>{ad.bathrooms}</span>
              </div>
            )}
          </div>
        )}

        {/* Languages */}
        {ad.languages && ad.languages.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {ad.languages.slice(0, 3).map(lang => (
              <Badge key={lang.id} variant="secondary" className="text-xs">
                {lang.name}
              </Badge>
            ))}
            {ad.languages.length > 3 && (
              <Badge variant="secondary" className="text-xs">
                +{ad.languages.length - 3}
              </Badge>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
          {isExpiringSoon() && (
            <div className="flex items-center gap-1 text-xs text-accent">
              <Clock className="w-3 h-3" />
              <span>Expiring soon</span>
            </div>
          )}
          <div className="flex items-center gap-1 text-xs text-primary ml-auto font-medium">
            <MessageSquare className="w-3 h-3" />
            <span>View & Message</span>
          </div>
        </div>
      </div>
    </article>
  );
}
