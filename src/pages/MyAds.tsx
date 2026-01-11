import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { useAds, useAdMutations } from '@/hooks/useAds';
import { Ad } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  Plus,
  MapPin,
  Euro,
  Clock,
  Edit,
  RefreshCw,
  Archive,
  Trash2,
  Eye,
  FileText,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

function AdRow({ ad, onRefresh, onArchive, onDelete }: { 
  ad: Ad; 
  onRefresh: () => void; 
  onArchive: () => void;
  onDelete: () => void;
}) {
  const getDaysLeft = () => {
    const expiresAt = new Date(ad.expires_at);
    const now = new Date();
    return Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
  };

  const daysLeft = getDaysLeft();
  const isExpired = ad.status === 'archived' || daysLeft === 0;
  const isExpiringSoon = daysLeft <= 3 && !isExpired;

  return (
    <div className="landa-card p-4 md:p-5">
      <div className="flex flex-col md:flex-row md:items-center gap-4">
        {/* Main info */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className={`landa-badge text-xs ${ad.ad_type === 'offering_room' ? 'landa-badge-teal' : 'bg-accent/10 text-accent'}`}>
              {ad.ad_type === 'offering_room' ? 'Room' : 'Looking'}
            </span>
            {ad.status === 'archived' && (
              <Badge variant="secondary">Archived</Badge>
            )}
            {ad.status === 'removed' && (
              <Badge variant="destructive">Removed</Badge>
            )}
            {isExpiringSoon && (
              <Badge variant="outline" className="text-accent border-accent">
                <Clock className="w-3 h-3 mr-1" />
                {daysLeft}d left
              </Badge>
            )}
            {ad.is_featured && (
              <Badge className="bg-amber-100 text-amber-800">Featured</Badge>
            )}
          </div>
          
          <Link to={`/ads/${ad.id}`} className="hover:underline">
            <h3 className="font-semibold text-foreground line-clamp-1">{ad.title}</h3>
          </Link>
          
          <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              {ad.location?.name}
            </span>
            <span className="flex items-center gap-1">
              <Euro className="w-3.5 h-3.5" />
              €{ad.budget_min}-{ad.budget_max}
            </span>
            <span className="text-xs">
              Posted {formatDistanceToNow(new Date(ad.created_at), { addSuffix: true })}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-2">
          <Link to={`/ads/${ad.id}`}>
            <Button variant="outline" size="sm" className="gap-1.5">
              <Eye className="w-4 h-4" />
              <span className="hidden sm:inline">View</span>
            </Button>
          </Link>
          
          <Link to={`/ads/${ad.id}/edit`}>
            <Button variant="outline" size="sm" className="gap-1.5">
              <Edit className="w-4 h-4" />
              <span className="hidden sm:inline">Edit</span>
            </Button>
          </Link>
          
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            className="gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="hidden sm:inline">{isExpired ? 'Reactivate' : 'Refresh'}</span>
          </Button>
          
          {!isExpired && (
            <Button
              variant="outline"
              size="sm"
              onClick={onArchive}
              className="gap-1.5"
            >
              <Archive className="w-4 h-4" />
              <span className="hidden sm:inline">Archive</span>
            </Button>
          )}
          
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5 text-destructive hover:text-destructive">
                <Trash2 className="w-4 h-4" />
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
                <AlertDialogAction onClick={onDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  );
}

export default function MyAds() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const { ads, loading, refetch } = useAds({ userId: user?.id, includeArchived: true });
  const { refreshAd, archiveAd, deleteAd } = useAdMutations();
  const [activeTab, setActiveTab] = useState('active');

  // Redirect if not logged in
  if (!authLoading && !user) {
    navigate('/login', { state: { from: '/my-ads' } });
    return null;
  }

  const activeAds = ads.filter(ad => ad.status === 'active');
  const archivedAds = ads.filter(ad => ad.status === 'archived');

  const handleRefresh = async (adId: string) => {
    if (await refreshAd(adId)) {
      refetch();
    }
  };

  const handleArchive = async (adId: string) => {
    if (await archiveAd(adId)) {
      refetch();
    }
  };

  const handleDelete = async (adId: string) => {
    if (await deleteAd(adId)) {
      refetch();
    }
  };

  if (authLoading || loading) {
    return (
      <Layout>
        <div className="landa-section">
          <div className="landa-container">
            <Skeleton className="h-10 w-48 mb-8" />
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="landa-section">
        <div className="landa-container">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
                My Ads
              </h1>
              <p className="text-muted-foreground">
                Manage your listings
              </p>
            </div>
            <Link to="/ads/create">
              <Button className="landa-btn-primary gap-2">
                <Plus className="w-4 h-4" />
                Post New Ad
              </Button>
            </Link>
          </div>

          {ads.length === 0 ? (
            <div className="text-center py-16 landa-card">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                <FileText className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">You haven't posted any ads yet</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Create your first listing — it's free and takes less than 2 minutes. 
                Your ad will be visible for 15 days.
              </p>
              <Link to="/ads/create">
                <Button className="landa-btn-primary">Post Your First Ad</Button>
              </Link>
            </div>
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="mb-6">
                <TabsTrigger value="active" className="gap-2">
                  Active
                  {activeAds.length > 0 && (
                    <Badge variant="secondary" className="ml-1">{activeAds.length}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="archived" className="gap-2">
                  Archived
                  {archivedAds.length > 0 && (
                    <Badge variant="secondary" className="ml-1">{archivedAds.length}</Badge>
                  )}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="active" className="space-y-4">
                {activeAds.length === 0 ? (
                  <div className="text-center py-12 landa-card">
                    <p className="text-muted-foreground mb-2">No active listings</p>
                    <p className="text-sm text-muted-foreground mb-4">Your ads may have expired or been archived.</p>
                    <Link to="/ads/create">
                      <Button className="landa-btn-primary">Post New Ad</Button>
                    </Link>
                  </div>
                ) : (
                  activeAds.map(ad => (
                    <AdRow
                      key={ad.id}
                      ad={ad}
                      onRefresh={() => handleRefresh(ad.id)}
                      onArchive={() => handleArchive(ad.id)}
                      onDelete={() => handleDelete(ad.id)}
                    />
                  ))
                )}
              </TabsContent>

              <TabsContent value="archived" className="space-y-4">
                {archivedAds.length === 0 ? (
                  <div className="text-center py-12 landa-card">
                    <p className="text-muted-foreground mb-2">No archived listings</p>
                    <p className="text-sm text-muted-foreground">Expired or archived ads will appear here. You can reactivate them anytime.</p>
                  </div>
                ) : (
                  archivedAds.map(ad => (
                    <AdRow
                      key={ad.id}
                      ad={ad}
                      onRefresh={() => handleRefresh(ad.id)}
                      onArchive={() => handleArchive(ad.id)}
                      onDelete={() => handleDelete(ad.id)}
                    />
                  ))
                )}
              </TabsContent>
            </Tabs>
          )}
        </div>
      </div>
    </Layout>
  );
}
