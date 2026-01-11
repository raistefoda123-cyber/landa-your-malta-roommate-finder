import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useMyProfile } from '@/hooks/useProfile';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, User, Languages, Phone, Save } from 'lucide-react';

export default function Settings() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading, signOut } = useAuth();
  const { 
    profile, 
    languages, 
    allLanguages, 
    loading, 
    saving, 
    updateProfile, 
    updateLanguages 
  } = useMyProfile();

  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [hasChanges, setHasChanges] = useState(false);

  // Initialize form with profile data
  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setBio(profile.bio || '');
      setWhatsappNumber(profile.whatsapp_number || '');
    }
  }, [profile]);

  useEffect(() => {
    setSelectedLanguages(languages.map(l => l.id));
  }, [languages]);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  // Track changes
  useEffect(() => {
    if (!profile) return;
    
    const profileChanged = 
      fullName !== (profile.full_name || '') ||
      bio !== (profile.bio || '') ||
      whatsappNumber !== (profile.whatsapp_number || '');

    const languagesChanged = 
      JSON.stringify(selectedLanguages.sort()) !== 
      JSON.stringify(languages.map(l => l.id).sort());

    setHasChanges(profileChanged || languagesChanged);
  }, [fullName, bio, whatsappNumber, selectedLanguages, profile, languages]);

  const handleSave = async () => {
    let success = true;

    // Update profile fields if changed
    if (
      fullName !== (profile?.full_name || '') ||
      bio !== (profile?.bio || '') ||
      whatsappNumber !== (profile?.whatsapp_number || '')
    ) {
      success = await updateProfile({
        full_name: fullName,
        bio: bio,
        whatsapp_number: whatsappNumber,
      });
    }

    // Update languages if changed
    if (
      success &&
      JSON.stringify(selectedLanguages.sort()) !== 
      JSON.stringify(languages.map(l => l.id).sort())
    ) {
      success = await updateLanguages(selectedLanguages);
    }

    if (success) {
      setHasChanges(false);
    }
  };

  const toggleLanguage = (langId: string) => {
    setSelectedLanguages(prev => 
      prev.includes(langId)
        ? prev.filter(id => id !== langId)
        : [...prev, langId]
    );
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (authLoading || loading) {
    return (
      <Layout>
        <div className="landa-container py-12">
          <div className="text-center text-muted-foreground">Loading...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="landa-container py-8 max-w-2xl">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <h1 className="text-3xl font-bold mb-8">Settings</h1>

        {/* Profile Information */}
        <Card className="landa-card mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Profile Information
            </CardTitle>
            <CardDescription>
              This information is visible on your public profile and helps others know who they're talking to.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name *</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                maxLength={100}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell others a bit about yourself..."
                maxLength={500}
                rows={4}
              />
              <p className="text-sm text-muted-foreground">
                {bio.length}/500 characters
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Contact Information */}
        <Card className="landa-card mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Phone className="w-5 h-5" />
              WhatsApp Contact
            </CardTitle>
            <CardDescription>
              Optional. If you add this, you can choose to show it on your ads for direct contact.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label htmlFor="whatsapp">WhatsApp Number</Label>
              <Input
                id="whatsapp"
                type="tel"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="+356 1234 5678"
              />
              <p className="text-sm text-muted-foreground">
                Include country code for international numbers.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Languages */}
        <Card className="landa-card mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Languages className="w-5 h-5" />
              Languages Spoken
            </CardTitle>
            <CardDescription>
              Select all languages you speak fluently. This helps people find compatible flatmates.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {allLanguages.map((lang) => (
                <label
                  key={lang.id}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <Checkbox
                    checked={selectedLanguages.includes(lang.id)}
                    onCheckedChange={() => toggleLanguage(lang.id)}
                  />
                  <span className="text-sm">{lang.name}</span>
                </label>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex items-center justify-between">
          <Button
            onClick={handleSave}
            disabled={!hasChanges || saving}
            className="landa-btn-primary"
          >
            <Save className="w-4 h-4 mr-2" />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>

        <Separator className="my-8" />

        {/* Account Actions */}
        <Card className="landa-card border-destructive/20">
          <CardHeader>
            <CardTitle className="text-destructive">Account</CardTitle>
          </CardHeader>
          <CardContent>
            <Button 
              variant="outline" 
              onClick={handleSignOut}
              className="text-destructive hover:text-destructive"
            >
              Sign Out
            </Button>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
