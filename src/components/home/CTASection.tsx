import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, Users } from 'lucide-react';

export function CTASection() {
  return (
    <section className="landa-section">
      <div className="landa-container">
        <div className="relative overflow-hidden rounded-3xl p-8 md:p-16 text-center" style={{ background: 'var(--gradient-hero)' }}>
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
          
          <div className="relative">
            <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
              Ready to Find Your People?
            </h2>
            <p className="text-lg text-primary-foreground/80 mb-8 max-w-2xl mx-auto">
              Join hundreds of people in Malta who've found flatmates they actually like living with. 
              It's free, simple, and takes under 2 minutes.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/auth?mode=signup">
                <Button size="lg" className="bg-white text-primary hover:bg-white/90 gap-2 px-8">
                  <Users className="w-5 h-5" />
                  Create Free Account
                </Button>
              </Link>
              <Link to="/ads">
                <Button
  size="lg"
  variant="outline"
  className="border-white/60 text-white bg-transparent hover:bg-white/10 px-8 gap-2">
                  Browse Listings
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
