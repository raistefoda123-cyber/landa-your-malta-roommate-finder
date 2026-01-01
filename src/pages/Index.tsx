import { Layout } from '@/components/layout/Layout';
import { HeroSection } from '@/components/home/HeroSection';
import { FeaturedAds } from '@/components/home/FeaturedAds';
import { HowItWorks } from '@/components/home/HowItWorks';
import { CTASection } from '@/components/home/CTASection';

const Index = () => {
  return (
    <Layout>
      <HeroSection />
      <FeaturedAds />
      <HowItWorks />
      <CTASection />
    </Layout>
  );
};

export default Index;
