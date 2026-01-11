export type AdType = 'looking_for_flatmate' | 'offering_room';
export type AdStatus = 'active' | 'archived' | 'removed';
export type ReportStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed';
export type AppRole = 'admin' | 'user';

export interface Language {
  id: string;
  code: string;
  name: string;
}

export interface MaltaLocation {
  id: string;
  name: string;
  region: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  bio: string | null;
  avatar_url: string | null;
  whatsapp_number: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicProfile {
  id: string;
  full_name: string;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Ad {
  id: string;
  user_id: string;
  ad_type: AdType;
  title: string;
  description: string;
  location_id: string;
  budget_min: number;
  budget_max: number;
  bedrooms: number | null;
  bathrooms: number | null;
  is_featured: boolean;
  is_priority: boolean;
  status: AdStatus;
  whatsapp_visible: boolean;
  whatsapp_number: string | null;
  created_at: string;
  updated_at: string;
  expires_at: string;
  refreshed_at: string | null;
  // Joined data
  location?: MaltaLocation;
  profile?: PublicProfile;
  languages?: Language[];
  images?: AdImage[];
}

export interface AdImage {
  id: string;
  ad_id: string;
  url: string;
  is_primary: boolean;
  created_at: string;
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  ad_id: string | null;
  content: string;
  is_read: boolean;
  created_at: string;
  sender?: PublicProfile;
  receiver?: PublicProfile;
}

export interface MessageAttachment {
  id: string;
  message_id: string;
  conversation_id: string;
  owner_id: string;
  path: string;
  mime_type: string;
  size: number;
  width: number | null;
  height: number | null;
  created_at: string;
}

export interface Conversation {
  id: string;
  participant_1: string;
  participant_2: string;
  ad_id: string | null;
  last_message_at: string;
  created_at: string;
  other_user?: PublicProfile;
  ad?: Ad;
  last_message?: Message;
  unread_count?: number;
}

export interface Report {
  id: string;
  reporter_id: string;
  reported_ad_id: string | null;
  reported_user_id: string | null;
  reason: string;
  details: string | null;
  status: ReportStatus;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  reporter?: Profile;
  reported_ad?: Ad;
  reported_user?: Profile;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  created_at: string;
}

export interface SuspendedUser {
  id: string;
  user_id: string;
  reason: string;
  suspended_by: string;
  suspended_at: string;
  suspended_until: string | null;
  user?: Profile;
}
