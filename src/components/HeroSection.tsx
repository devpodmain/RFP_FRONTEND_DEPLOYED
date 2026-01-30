
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, Sparkles, Zap, Rocket } from 'lucide-react';

const HeroSection = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 mesh-gradient"></div>
      <div className="absolute inset-0 particles-bg"></div>
      
      {/* Floating Elements */}
      <div className="absolute top-20 left-10 floating-effect animate-delay-200">
        <div className="w-20 h-20 rounded-full bg-primary/10 backdrop-blur-sm pulse-glow"></div>
      </div>
      <div className="absolute top-40 right-20 floating-effect animate-delay-600">
        <div className="w-16 h-16 rounded-full bg-accent/10 backdrop-blur-sm pulse-glow"></div>
      </div>
      <div className="absolute bottom-40 left-20 floating-effect animate-delay-400">
        <div className="w-12 h-12 rounded-full bg-primary/20 backdrop-blur-sm pulse-glow"></div>
      </div>
      
      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="animate-fade-in-up">
          <div className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 mb-8 border border-white/20">
            <Sparkles className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium">Next-Gen RFP Automation</span>
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
          </div>
        </div>

        <div className="animate-fade-in-up animate-delay-200">
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold mb-8 leading-tight">
            <span className="block text-shimmer">Revolutionize</span>
            <span className="block">Your RFP Process</span>
            <span className="block text-gradient">with AI Magic</span>
          </h1>
        </div>

        <div className="animate-fade-in-up animate-delay-400">
          <p className="text-xl md:text-2xl text-gray-600 mb-12 max-w-4xl mx-auto leading-relaxed">
            Transform countless hours of manual RFP analysis into minutes with our revolutionary AI platform. 
            Extract questions intelligently, manage profiles seamlessly, and craft winning proposals effortlessly.
          </p>
        </div>

        <div className="animate-fade-in-up animate-delay-600">
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-16">
            <Link to="/register">
              <Button size="lg" className="btn-premium px-10 py-4 text-lg font-semibold rounded-full min-w-[200px]">
                <Rocket className="mr-2 h-5 w-5" />
                Start Your Journey
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            
            <Link to="/dashboard">
              <Button variant="outline" size="lg" className="px-10 py-4 text-lg font-semibold rounded-full min-w-[200px] bg-white/10 backdrop-blur-md border-white/20 hover:bg-white/20 hover-scale">
                <Zap className="mr-2 h-5 w-5" />
                See It In Action
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="animate-fade-in-up animate-delay-800">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-3xl mx-auto">
            {[
              { number: "10x", label: "Faster Processing" },
              { number: "99%", label: "Accuracy Rate" },
              { number: "500+", label: "Happy Clients" },
              { number: "24/7", label: "AI Support" }
            ].map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-gradient mb-2">{stat.number}</div>
                <div className="text-sm text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Gradient Fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-white to-transparent"></div>
    </section>
  );
};

export default HeroSection;
