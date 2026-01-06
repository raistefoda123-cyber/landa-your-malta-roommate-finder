-- Add bedrooms and bathrooms columns to ads table
ALTER TABLE public.ads 
ADD COLUMN bedrooms integer,
ADD COLUMN bathrooms integer;

-- Add constraints to ensure reasonable values
ALTER TABLE public.ads 
ADD CONSTRAINT ads_bedrooms_check CHECK (bedrooms IS NULL OR (bedrooms >= 0 AND bedrooms <= 20)),
ADD CONSTRAINT ads_bathrooms_check CHECK (bathrooms IS NULL OR (bathrooms >= 0 AND bathrooms <= 10));