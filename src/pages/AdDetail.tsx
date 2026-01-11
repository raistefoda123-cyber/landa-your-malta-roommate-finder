import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { useAd, useAdMutations } from '@/hooks/useAds';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ReportAdModal } from '@/components/ads/ReportAdModal';
import { ImageCarousel } from '@/components/ads/ImageCarousel';
import { RelatedAds } from '@/components/ads/RelatedAds';
import { Seo } from '@/components/Seo';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  MapPin,
  Euro,
  Clock,
  Star,
  MessageSquare,
  ArrowLeft,
  Edit,
  RefreshCw,
  Archive,
  Trash2,
  Flag,
  ExternalLink,
  Bed,
  Bath,
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

export default function AdDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { ad, loading } = useAd(id);
  const { user } = useAuth();
  const { refreshAd, archiveAd, deleteAd, loading: mutationLoading } = useAdMutations();
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const isOwner = user && ad && user.id === ad.user_id;

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getDaysLeft = () => {
    if (!ad) return 0;
    const expiresAt = new Date(ad.expires_at);
    const now = new Date();
    return Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
  };

  const handleRefresh = async () => {
    if (ad && await refreshAd(ad.id)) {
      window.location.reload();
    }
  };

  const handleArchive = async () => {
    if (ad && await archiveAd(ad.id)) {
      navigate('/my-ads');
    }
  };

  const handleDelete = async () => {
    if (ad && await deleteAd(ad.id)) {
      navigate('/my-ads');
    }
  };

  const defaultDescription = 'Rooms and flatmates in Malta. Browse active listings on Landa.';

  if (loading) {
    return (
      <Layout>
        <Seo
          title="Listing | Landa"
          description={defaultDescription}
        />
        <div className="landa-section">
          <div className="landa-container max-w-4xl">
            <Skeleton className="h-8 w-32 mb-6" />
            <div className="landa-card p-6 md:p-8">
              <Skeleton className="h-8 w-3/4 mb-4" />
              <Skeleton className="h-4 w-1/2 mb-8" />
              <Skeleton className="h-32 w-full mb-6" />
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!ad) {
    return (
      <Layout>
        <Seo
          title="Listing unavailable | Landa"
          description={defaultDescription}
        />
        <div className="landa-section">
          <div className="landa-container max-w-4xl text-center py-16">
            <div className="landa-card p-8">
              <h1 className="text-2xl font-bold text-foreground mb-4">This listing is no longer available</h1>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                The ad may have expired (after 15 days), been archived by the owner, 
                or removed. Check out other listings instead.
              </p>
              <Link to="/rooms">
                <Button className="landa-btn-primary">Browse Active Listings</Button>
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  const backToListings = ad.ad_type === 'looking_for_flatmate'
    ? '/flatmates'
    : '/rooms';
  const daysLeft = getDaysLeft();
  const isExpired = ad.status === 'archived' || daysLeft === 0;
  const whatsappNumber = ad.whatsapp_number ? ad.whatsapp_number.trim() : '';
  const whatsappDigits = whatsappNumber.replace(/\D/g, '');
  const showWhatsapp = ad.whatsapp_visible && whatsappDigits.length > 0;
  const locationLabel = ad.location?.name
    ? [ad.location.name, ad.location.region].filter(Boolean).join(', ')
    : 'Malta';
  const rawSnippet = (ad.description || '')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const shortSnippet = rawSnippet.length > 140
    ? `${rawSnippet.slice(0, 137)}...`
    : rawSnippet;
  const seoDescription = `${locationLabel} — ${shortSnippet || 'Room and flatmate listing on Landa.'}`;
  const ogImage = ad.images && ad.images.length > 0 ? ad.images[0] : undefined;

  return (
    <Layout>
      <Seo
        title={`${ad.title} | Landa`}
        description={seoDescription}
        ogType="article"
        ogImage={ogImage}
      />
      <div className="landa-section">
        <div className="landa-container max-w-4xl">
          {/* Back button */}
          <Link to={backToListings} className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to listings
          </Link>

          {/* Status banner for expired/archived */}
          {isExpired && (
            <div className="bg-accent/10 border border-accent/20 rounded-lg p-4 mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Archive className="w-5 h-5 text-accent mt-0.5" />
                  <div>
                    <span className="text-accent font-medium block">
                      This listing has {ad.status === 'archived' ? 'been archived' : 'expired'}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {isOwner 
                        ? "You can reactivate it for another 15 days anytime."
                        : "The poster may no longer be looking."
                      }
                    </span>
                  </div>
                </div>
                {isOwner && (
                  <Button onClick={handleRefresh} disabled={mutationLoading} size="sm" className="gap-2 shrink-0">
                    <RefreshCw className="w-4 h-4" />
                    Reactivate for 15 days
                  </Button>
                )}
              </div>
            </div>
          )}

          <div className="landa-card p-6 md:p-8">
            {/* Image Gallery */}
            {ad.images && ad.images.length > 0 && (
              <div className="mb-6 -mx-6 -mt-6 md:-mx-8 md:-mt-8">
                <ImageCarousel 
                  images={ad.images} 
                  aspectRatio="video"
                  showNavigation={true}
                />
              </div>
            )}

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-6">
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  {ad.is_featured && (
                    <span className="landa-badge-featured">
                      <Star className="w-3 h-3 mr-1" />
                      Featured
                    </span>
                  )}
                  <span className={`landa-badge ${ad.ad_type === 'offering_room' ? 'landa-badge-teal' : 'bg-accent/10 text-accent'}`}>
                    {ad.ad_type === 'offering_room' ? 'Room Available' : 'Looking for Room'}
                  </span>
                  {!isExpired && daysLeft <= 3 && (
                    <span className="landa-badge bg-accent/10 text-accent">
                      <Clock className="w-3 h-3 mr-1" />
                      {daysLeft} days left
                    </span>
                  )}
                </div>
                <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                  {ad.title}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4 text-primary" />
                    <span>{ad.location?.name}, {ad.location?.region}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Euro className="w-4 h-4 text-primary" />
                    <span className="font-semibold text-foreground">
                      €{ad.budget_min} - €{ad.budget_max}
                    </span>
                    <span>/month</span>
                  </div>
                  {ad.bedrooms !== null && (
                    <div className="flex items-center gap-1">
                      <Bed className="w-4 h-4 text-primary" />
                      <span>{ad.bedrooms} bed{ad.bedrooms !== 1 ? 's' : ''}</span>
                    </div>
                  )}
                  {ad.bathrooms !== null && (
                    <div className="flex items-center gap-1">
                      <Bath className="w-4 h-4 text-primary" />
                      <span>{ad.bathrooms} bath{ad.bathrooms !== 1 ? 's' : ''}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Owner actions */}
              {isOwner && (
                <div className="flex flex-wrap gap-2">
                  <Link to={`/ads/${ad.id}/edit`}>
                    <Button variant="outline" size="sm" className="gap-2">
                      <Edit className="w-4 h-4" />
                      Edit
                    </Button>
                  </Link>
                  {!isExpired && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleRefresh}
                      disabled={mutationLoading}
                      className="gap-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Refresh
                    </Button>
                  )}
                  {!isExpired && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleArchive}
                      disabled={mutationLoading}
                      className="gap-2"
                    >
                      <Archive className="w-4 h-4" />
                      Archive
                    </Button>
                  )}
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" size="sm" className="gap-2 text-destructive hover:text-destructive">
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this ad?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This action cannot be undone. This will permanently delete your ad.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="mb-8">
              <h2 className="text-lg font-semibold text-foreground mb-3">Description</h2>
              <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">
                {ad.description}
              </p>
            </div>

            {/* Languages */}
            {ad.languages && ad.languages.length > 0 && (
              <div className="mb-8">
                <h2 className="text-lg font-semibold text-foreground mb-3">Languages</h2>
                <div className="flex flex-wrap gap-2">
                  {ad.languages.map(lang => (
                    <Badge key={lang.id} variant="secondary">
                      {lang.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Poster info */}
            <div className="border-t border-border pt-6">
              <div className="flex items-center justify-between">
                <Link to={`/profile/${ad.user_id}`} className="flex items-center gap-4 hover:opacity-80 transition-opacity">
                  <Avatar className="h-14 w-14 border-2 border-background shadow-soft">
                    <AvatarImage src={ad.profile?.avatar_url || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold text-lg">
                      {ad.profile ? getInitials(ad.profile.full_name) : 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-foreground text-lg hover:underline">{ad.profile?.full_name}</p>
                    <p className="text-sm text-muted-foreground">
                      Posted {formatDistanceToNow(new Date(ad.created_at), { addSuffix: true })}
                    </p>
                    {ad.refreshed_at && (
                      <p className="text-xs text-muted-foreground">
                        Refreshed {format(new Date(ad.refreshed_at), 'MMM d, yyyy')}
                      </p>
                    )}
                  </div>
                </Link>

                <div className="flex flex-col gap-2">
                  {isOwner ? (
                    <>
                      <Button className="landa-btn-primary gap-2 w-full" disabled>
                        <MessageSquare className="w-4 h-4" />
                        Send Message
                      </Button>
                      {showWhatsapp && (
                        <Button variant="outline" className="gap-2 w-full" disabled>
                          <ExternalLink className="w-4 h-4" />
                          WhatsApp
                        </Button>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Contact buttons are only shown to other users. You won't see them on your own listing.
                      </p>
                    </>
                  ) : (
                    <>
                      {user ? (
                        <Link to={`/messages?userId=${ad.user_id}&adId=${ad.id}`}>
                          <Button className="landa-btn-primary gap-2 w-full">
                            <MessageSquare className="w-4 h-4" />
                            Send Message
                          </Button>
                        </Link>
                      ) : (
                        <Link to="/login">
                          <Button className="landa-btn-primary gap-2 w-full">
                            <MessageSquare className="w-4 h-4" />
                            Log in to Message
                          </Button>
                        </Link>
                      )}
                      {showWhatsapp && (
                        <a
                          href={`https://wa.me/${whatsappDigits}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button variant="outline" className="gap-2 w-full">
                            <ExternalLink className="w-4 h-4" />
                            WhatsApp
                          </Button>
                        </a>
                      )}
                      {user && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="gap-2 text-muted-foreground hover:text-foreground" 
                          title="Report inappropriate content"
                          onClick={() => setReportModalOpen(true)}
                        >
                          <Flag className="w-4 h-4" />
                          <span className="hidden sm:inline">Report this listing</span>
                          <span className="sm:hidden">Report</span>
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Related Ads */}
          <RelatedAds currentAd={ad} limit={4} />
        </div>
      </div>

      {/* Report Modal */}
      {ad && (
        <ReportAdModal
          adId={ad.id}
          adTitle={ad.title}
          isOpen={reportModalOpen}
          onClose={() => setReportModalOpen(false)}
        />
      )}
    </Layout>
  );
}
