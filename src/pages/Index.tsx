import { Layout } from '@/components/layout/Layout';
import { HeroSection } from '@/components/home/HeroSection';
import { FeaturedAds } from '@/components/home/FeaturedAds';
import { HowItWorks } from '@/components/home/HowItWorks';
import { CTASection } from '@/components/home/CTASection';
import { Seo } from '@/components/Seo';

const Index = () => {
  return (
    <Layout>
      <Seo
        title="Landa — Rooms & Flatmates in Malta"
        description="Find rooms and flatmates in Malta. Fresh listings from real people, no agents."
      />
      <HeroSection />
      <FeaturedAds />
      <HowItWorks />
      <CTASection />
    </Layout>
  );
};

export default Index;
