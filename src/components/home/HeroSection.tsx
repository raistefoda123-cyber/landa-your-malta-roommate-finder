import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Search, Users, Shield, Clock, CheckCircle } from 'lucide-react';

export function HeroSection() {
  return (
    <section className="relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-accent/5" />
      
      {/* Decorative elements */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-float" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />

      <div className="relative landa-container py-20 md:py-32">
        <div className="max-w-3xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-8 animate-fadeIn">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse-soft" />
            The easiest way to find flatmates in Malta
          </div>

          {/* Headline */}
          <h1 className="text-4xl md:text-6xl font-extrabold text-foreground mb-6 animate-slideUp">
            Find Your{' '}
            <span className="landa-gradient-text">Flatmate</span>{' '}
            in Malta
          </h1>

          {/* Subheadline */}
          <p className="text-lg md:text-xl text-muted-foreground mb-10 animate-slideUp" style={{ animationDelay: '0.1s' }}>
            Skip the Facebook groups. Connect directly with flatmates 
            and discover rooms across Malta — all in one place.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16 animate-slideUp" style={{ animationDelay: '0.2s' }}>
            <Link to="/ads?type=offering_room">
              <Button className="landa-btn-primary text-lg px-8 py-6 w-full sm:w-auto">
                <Search className="w-5 h-5" />
                Browse Rooms
              </Button>
            </Link>
            <Link to="/ads/create">
              <Button className="landa-btn-secondary text-lg px-8 py-6 w-full sm:w-auto">
                <Users className="w-5 h-5" />
                Post a Free Ad
              </Button>
            </Link>
          </div>

          {/* Trust indicators */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 animate-slideUp" style={{ animationDelay: '0.3s' }}>
            <div className="flex items-center justify-center gap-3 text-muted-foreground">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <span className="text-sm font-medium">Direct messaging</span>
            </div>
            <div className="flex items-center justify-center gap-3 text-muted-foreground">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-primary" />
              </div>
              <div className="text-sm font-medium text-left">
                <div>Fresh listings</div>
                <div className="text-xs text-muted-foreground">Ads stay active for 15 days</div>
              </div>
            </div>
            <div className="flex items-center justify-center gap-3 text-muted-foreground">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-primary" />
              </div>
              <span className="text-sm font-medium">Community moderated</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
