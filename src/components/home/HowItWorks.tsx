import { UserPlus, FileText, MessageSquare, Home } from 'lucide-react';

const steps = [
  {
    icon: UserPlus,
    title: 'Create Your Profile',
    description: 'Sign up with your real name and tell us about yourself. Add the languages you speak.',
  },
  {
    icon: FileText,
    title: 'Post or Browse Ads',
    description: 'Looking for a room? Or have one to offer? Create an ad or browse existing listings.',
  },
  {
    icon: MessageSquare,
    title: 'Connect Safely',
    description: 'Message other users directly through our secure platform. No personal info shared until you\'re ready.',
  },
  {
    icon: Home,
    title: 'Find Your Match',
    description: 'Meet in person, visit the property, and find your perfect flatmate or room.',
  },
];

export function HowItWorks() {
  return (
    <section className="landa-section">
      <div className="landa-container">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            How Landa Works
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Finding your next home or flatmate has never been easier
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <div key={index} className="relative text-center">
              {/* Connector line (desktop only) */}
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-10 left-[60%] w-[80%] h-0.5 bg-border" />
              )}
              
              {/* Step number */}
              <div className="relative inline-flex">
                <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 mx-auto">
                  <step.icon className="w-8 h-8 text-primary" />
                </div>
                <span className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center">
                  {index + 1}
                </span>
              </div>
              
              <h3 className="text-xl font-semibold text-foreground mb-3">
                {step.title}
              </h3>
              <p className="text-muted-foreground">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
