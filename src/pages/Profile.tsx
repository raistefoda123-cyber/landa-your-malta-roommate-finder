import { useParams, Link, useNavigate } from 'react-router-dom';
import { usePublicProfile } from '@/hooks/useProfile';
import { useAuth } from '@/hooks/useAuth';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { 
  User, 
  Calendar, 
  MapPin, 
  MessageCircle, 
  Languages as LanguagesIcon,
  Home,
  Users,
  ArrowLeft
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function Profile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile, loading } = usePublicProfile(userId);

  const isOwnProfile = user?.id === userId;

  if (loading) {
    return (
      <Layout>
        <div className="landa-container py-12">
          <div className="text-center text-muted-foreground">Loading profile...</div>
        </div>
      </Layout>
    );
  }

  if (!profile) {
    return (
      <Layout>
        <div className="landa-container py-12">
          <div className="text-center landa-card p-8 max-w-md mx-auto">
            <User className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h1 className="text-2xl font-bold mb-2">Profile Not Available</h1>
            <p className="text-muted-foreground mb-6">
              This user's profile doesn't exist or may have been removed.
            </p>
            <Button onClick={() => navigate('/ads')}>Browse Listings</Button>
          </div>
        </div>
      </Layout>
    );
  }

  const handleStartConversation = () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    navigate(`/messages?userId=${userId}`);
  };

  return (
    <Layout>
      <div className="landa-container py-8">
        <Link 
          to="/ads" 
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to ads
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Info */}
          <div className="lg:col-span-1">
            <Card className="landa-card">
              <CardContent className="p-6">
                <div className="text-center mb-6">
                  <Avatar className="w-24 h-24 mx-auto mb-4">
                    <AvatarImage src={profile.avatar_url || undefined} />
                    <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                      {profile.full_name?.charAt(0) || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <h1 className="text-2xl font-bold">{profile.full_name}</h1>
                  <div className="flex items-center justify-center gap-2 mt-2">
                    <span className="inline-flex items-center gap-1 text-sm text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                      <User className="w-3 h-3" />
                      Verified Member
                    </span>
                  </div>
                  <p className="text-muted-foreground flex items-center justify-center gap-1 mt-2 text-sm">
                    <Calendar className="w-4 h-4" />
                    Member since {formatDistanceToNow(new Date(profile.created_at), { addSuffix: true })}
                  </p>
                </div>

                {profile.bio && (
                  <div className="mb-6">
                    <h3 className="font-semibold mb-2">About</h3>
                    <p className="text-muted-foreground whitespace-pre-wrap">{profile.bio}</p>
                  </div>
                )}

                {profile.languages && profile.languages.length > 0 && (
                  <div className="mb-6">
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <LanguagesIcon className="w-4 h-4" />
                      Languages
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {profile.languages.map((lang) => (
                        <Badge key={lang.id} variant="secondary">
                          {lang.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {!isOwnProfile && user && (
                  <Button 
                    onClick={handleStartConversation}
                    className="landa-btn-primary w-full"
                  >
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Send Message
                  </Button>
                )}

                {isOwnProfile && (
                  <Button 
                    onClick={() => navigate('/settings')}
                    variant="outline"
                    className="w-full"
                  >
                    Edit Profile
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Active Ads */}
          <div className="lg:col-span-2">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Home className="w-5 h-5" />
              Active Listings ({profile.activeAds?.length || 0})
            </h2>

            {!profile.activeAds || profile.activeAds.length === 0 ? (
              <Card className="landa-card">
                <CardContent className="p-8 text-center text-muted-foreground">
                  <Home className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="font-medium text-foreground mb-1">No active listings</p>
                  <p className="text-sm">This user doesn't have any active listings at the moment.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {profile.activeAds.map((ad) => (
                  <Link key={ad.id} to={`/ads/${ad.id}`}>
                    <Card className="landa-card hover:shadow-lg transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge 
                                variant="secondary" 
                                className={ad.ad_type === 'offering_room' ? 'landa-badge-teal' : 'landa-badge-coral'}
                              >
                                {ad.ad_type === 'offering_room' ? (
                                  <><Home className="w-3 h-3 mr-1" /> Offering Room</>
                                ) : (
                                  <><Users className="w-3 h-3 mr-1" /> Looking for Flatmate</>
                                )}
                              </Badge>
                            </div>
                            <h3 className="font-semibold text-lg mb-1">{ad.title}</h3>
                            {ad.location && (
                              <p className="text-muted-foreground flex items-center gap-1 text-sm">
                                <MapPin className="w-4 h-4" />
                                {ad.location.name}, {ad.location.region}
                              </p>
                            )}
                            <p className="text-primary font-semibold mt-2">
                              €{ad.budget_min} - €{ad.budget_max}/month
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
