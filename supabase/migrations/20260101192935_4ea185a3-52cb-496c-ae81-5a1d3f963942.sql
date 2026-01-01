-- Create enum for ad types
CREATE TYPE public.ad_type AS ENUM ('looking_for_flatmate', 'offering_room');

-- Create enum for ad status
CREATE TYPE public.ad_status AS ENUM ('active', 'archived', 'removed');

-- Create enum for report status
CREATE TYPE public.report_status AS ENUM ('pending', 'reviewed', 'resolved', 'dismissed');

-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Languages table (static data)
CREATE TABLE public.languages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL
);

-- Insert common Malta languages
INSERT INTO public.languages (code, name) VALUES
  ('en', 'English'),
  ('mt', 'Maltese'),
  ('it', 'Italian'),
  ('fr', 'French'),
  ('de', 'German'),
  ('es', 'Spanish'),
  ('ar', 'Arabic'),
  ('ru', 'Russian'),
  ('zh', 'Chinese'),
  ('pt', 'Portuguese');

-- Malta locations table
CREATE TABLE public.malta_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  region TEXT NOT NULL
);

-- Insert Malta locations
INSERT INTO public.malta_locations (name, region) VALUES
  ('Valletta', 'South Eastern'),
  ('Sliema', 'Northern Harbour'),
  ('St. Julian''s', 'Northern Harbour'),
  ('Gzira', 'Northern Harbour'),
  ('Msida', 'Northern Harbour'),
  ('Ta'' Xbiex', 'Northern Harbour'),
  ('Floriana', 'South Eastern'),
  ('Birkirkara', 'Northern'),
  ('Qormi', 'Northern'),
  ('Mosta', 'Northern'),
  ('Naxxar', 'Northern'),
  ('San Gwann', 'Northern'),
  ('Swieqi', 'Northern'),
  ('St. Paul''s Bay', 'Northern'),
  ('Bugibba', 'Northern'),
  ('Qawra', 'Northern'),
  ('Mellieha', 'Northern'),
  ('Attard', 'Western'),
  ('Balzan', 'Western'),
  ('Lija', 'Western'),
  ('Mdina', 'Western'),
  ('Rabat', 'Western'),
  ('Zebbug', 'Western'),
  ('Siggiewi', 'Western'),
  ('Zabbar', 'South Eastern'),
  ('Fgura', 'South Eastern'),
  ('Paola', 'South Eastern'),
  ('Tarxien', 'South Eastern'),
  ('Marsaskala', 'South Eastern'),
  ('Marsaxlokk', 'South Eastern'),
  ('Birzebbuga', 'South Eastern'),
  ('Gozo - Victoria', 'Gozo'),
  ('Gozo - Xlendi', 'Gozo'),
  ('Gozo - Marsalforn', 'Gozo'),
  ('Gozo - Nadur', 'Gozo'),
  ('Gozo - Xaghra', 'Gozo');

-- User profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  bio TEXT,
  avatar_url TEXT,
  whatsapp_number TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- User languages junction table
CREATE TABLE public.user_languages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  UNIQUE(user_id, language_id)
);

-- User roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);

-- Ads table
CREATE TABLE public.ads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ad_type public.ad_type NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  location_id UUID NOT NULL REFERENCES public.malta_locations(id),
  budget_min INTEGER NOT NULL CHECK (budget_min >= 0),
  budget_max INTEGER NOT NULL CHECK (budget_max >= budget_min),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_priority BOOLEAN NOT NULL DEFAULT false,
  status public.ad_status NOT NULL DEFAULT 'active',
  whatsapp_visible BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '15 days'),
  refreshed_at TIMESTAMPTZ
);

-- Ad languages junction table
CREATE TABLE public.ad_languages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ad_id UUID NOT NULL REFERENCES public.ads(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  UNIQUE(ad_id, language_id)
);

-- Ad images table
CREATE TABLE public.ad_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ad_id UUID NOT NULL REFERENCES public.ads(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Messages table
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ad_id UUID REFERENCES public.ads(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Conversations view helper table
CREATE TABLE public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_1 UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  participant_2 UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ad_id UUID REFERENCES public.ads(id) ON DELETE SET NULL,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(participant_1, participant_2, ad_id)
);

-- Reports table
CREATE TABLE public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reported_ad_id UUID REFERENCES public.ads(id) ON DELETE CASCADE,
  reported_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  details TEXT,
  status public.report_status NOT NULL DEFAULT 'pending',
  resolved_by UUID REFERENCES public.profiles(id),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (reported_ad_id IS NOT NULL OR reported_user_id IS NOT NULL)
);

-- Suspended users table
CREATE TABLE public.suspended_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  reason TEXT NOT NULL,
  suspended_by UUID NOT NULL REFERENCES public.profiles(id),
  suspended_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  suspended_until TIMESTAMPTZ
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_languages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_languages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suspended_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.languages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.malta_locations ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Function to check if user is suspended
CREATE OR REPLACE FUNCTION public.is_user_suspended(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.suspended_users
    WHERE user_id = _user_id
      AND (suspended_until IS NULL OR suspended_until > now())
  )
$$;

-- RLS Policies for languages (public read)
CREATE POLICY "Anyone can view languages" ON public.languages FOR SELECT USING (true);

-- RLS Policies for malta_locations (public read)
CREATE POLICY "Anyone can view locations" ON public.malta_locations FOR SELECT USING (true);

-- RLS Policies for profiles
CREATE POLICY "Anyone can view profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- RLS Policies for user_languages
CREATE POLICY "Anyone can view user languages" ON public.user_languages FOR SELECT USING (true);
CREATE POLICY "Users can manage own languages" ON public.user_languages FOR ALL USING (auth.uid() = user_id);

-- RLS Policies for user_roles
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all roles" ON public.user_roles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for ads
CREATE POLICY "Anyone can view active ads" ON public.ads FOR SELECT USING (status = 'active' OR user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can create ads" ON public.ads FOR INSERT WITH CHECK (auth.uid() = user_id AND NOT public.is_user_suspended(auth.uid()));
CREATE POLICY "Users can update own ads" ON public.ads FOR UPDATE USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can delete own ads" ON public.ads FOR DELETE USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- RLS Policies for ad_languages
CREATE POLICY "Anyone can view ad languages" ON public.ad_languages FOR SELECT USING (true);
CREATE POLICY "Ad owners can manage languages" ON public.ad_languages FOR ALL USING (
  EXISTS (SELECT 1 FROM public.ads WHERE ads.id = ad_id AND ads.user_id = auth.uid())
);

-- RLS Policies for ad_images
CREATE POLICY "Anyone can view ad images" ON public.ad_images FOR SELECT USING (true);
CREATE POLICY "Ad owners can manage images" ON public.ad_images FOR ALL USING (
  EXISTS (SELECT 1 FROM public.ads WHERE ads.id = ad_id AND ads.user_id = auth.uid())
);

-- RLS Policies for messages
CREATE POLICY "Users can view own messages" ON public.messages FOR SELECT USING (
  auth.uid() = sender_id OR auth.uid() = receiver_id
);
CREATE POLICY "Users can send messages" ON public.messages FOR INSERT WITH CHECK (
  auth.uid() = sender_id AND NOT public.is_user_suspended(auth.uid())
);
CREATE POLICY "Users can update own received messages" ON public.messages FOR UPDATE USING (auth.uid() = receiver_id);

-- RLS Policies for conversations
CREATE POLICY "Users can view own conversations" ON public.conversations FOR SELECT USING (
  auth.uid() = participant_1 OR auth.uid() = participant_2
);
CREATE POLICY "Users can create conversations" ON public.conversations FOR INSERT WITH CHECK (
  auth.uid() = participant_1 OR auth.uid() = participant_2
);
CREATE POLICY "Users can update own conversations" ON public.conversations FOR UPDATE USING (
  auth.uid() = participant_1 OR auth.uid() = participant_2
);

-- RLS Policies for reports
CREATE POLICY "Users can create reports" ON public.reports FOR INSERT WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "Users can view own reports" ON public.reports FOR SELECT USING (
  auth.uid() = reporter_id OR public.has_role(auth.uid(), 'admin')
);
CREATE POLICY "Admins can manage reports" ON public.reports FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for suspended_users
CREATE POLICY "Users can check own suspension" ON public.suspended_users FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage suspensions" ON public.suspended_users FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Function to create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1))
  );
  
  -- Assign default user role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  RETURN NEW;
END;
$$;

-- Trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ads_updated_at
  BEFORE UPDATE ON public.ads
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to archive expired ads (can be called by cron)
CREATE OR REPLACE FUNCTION public.archive_expired_ads()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.ads
  SET status = 'archived'
  WHERE status = 'active'
    AND expires_at < now();
END;
$$;

-- Enable realtime for messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;