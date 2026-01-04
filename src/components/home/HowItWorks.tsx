import { UserPlus, FileText, MessageSquare, Home } from 'lucide-react';

const steps = [
  {
    icon: UserPlus,
    title: 'Sign Up with Your Real Name',
    description: 'Create a profile in under a minute. We require real names to build trust.',
  },
  {
    icon: FileText,
    title: 'Post or Browse',
    description: 'Looking for a room? Have one to offer? Post a free ad or browse existing listings.',
  },
  {
    icon: MessageSquare,
    title: 'Message Directly',
    description: 'Contact people through our platform. Your email stays private until you decide to share.',
  },
  {
    icon: Home,
    title: 'Meet & Decide',
    description: 'Arrange viewings, meet in person, and find your perfect flatmate or room.',
  },
];

export function HowItWorks() {
  return (
    <section className="landa-section">
      <div className="landa-container">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Simple & Transparent
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            No complicated processes. No hidden fees. Just connect and find your match.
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
