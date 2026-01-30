
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { FileCheck, ArrowRight, Sparkles, Rocket, Star, MapPin, Mail } from 'lucide-react';
import Layout from '@/components/Layout';
import HeroSection from '@/components/HeroSection';
import FeaturesSection from '@/components/FeaturesSection';
import DemoVideoSection from '@/components/DemoVideoSection';
import ContactForm from '@/components/ContactForm';

const LandingPage = () => {
  const scrollToVideoDemo = () => {
    const element = document.getElementById('video-process');
    element?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <Layout>
      {/* Hero Section */}
      <HeroSection />

      {/* Features Section */}
      <FeaturesSection />

      {/* Demo Video Section */}
      <DemoVideoSection />

      {/* Premium CTA Section */}
      <section className="py-32 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 hero-gradient"></div>
        <div className="absolute inset-0 particles-bg"></div>
        
        <div className="max-w-6xl mx-auto text-center relative z-10">
            <div className="bg-gray-800/80 backdrop-blur-xl rounded-3xl p-16 border border-gray-600/30 card-glow">
              <div className="inline-flex items-center space-x-2 bg-primary/20 backdrop-blur-md rounded-full px-6 py-3 mb-8 border border-primary/30">
                <Star className="h-5 w-5 text-yellow-400" />
                <span className="text-sm font-medium text-white">Join the Revolution</span>
              </div>
              
              <h2 className="text-4xl md:text-6xl font-bold text-white mb-8">
                Ready to Transform Your 
                <span className="block text-shimmer">RFP Success Story?</span>
              </h2>
              
              <p className="text-xl text-gray-100 mb-12 max-w-3xl mx-auto leading-relaxed">
                Join thousands of forward-thinking companies who have revolutionized their proposal process. 
                Start your journey to unprecedented RFP success today.
              </p>
            
            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-12">
              <Link to="/register">
                <Button size="lg" className="btn-premium px-12 py-4 text-lg font-semibold rounded-full min-w-[250px]">
                  <Rocket className="mr-2 h-6 w-6" />
                  Start Free Trial
                  <ArrowRight className="ml-2 h-6 w-6" />
                </Button>
              </Link>
              
              <Button 
                variant="outline" 
                size="lg" 
                className="px-12 py-4 text-lg font-semibold rounded-full min-w-[250px] bg-white/10 backdrop-blur-md border-white/20 hover:bg-white/20 text-white hover-scale"
                onClick={scrollToVideoDemo}
              >
                <Sparkles className="mr-2 h-6 w-6" />
                See How It Works
              </Button>
            </div>
            
            {/* Trust Indicators */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 border-t border-gray-600/30">
              {[
                { number: "100+", label: "RFPs Processed" },
                { number: "95%", label: "Customer Satisfaction" },
                { number: "24/7", label: "Expert Support" }
              ].map((stat, index) => (
                <div key={index} className="text-center">
                  <div className="text-3xl md:text-4xl font-bold text-white mb-2">{stat.number}</div>
                  <div className="text-sm text-gray-200">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Enhanced Footer */}
      <footer className="bg-gray-900 text-white py-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        <div className="absolute inset-0 dark-gradient"></div>
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl"></div>
        
        <div className="max-w-6xl mx-auto relative z-10">
          {/* Company Info */}
          <div className="text-center mb-12">
            <div className="flex justify-center items-center space-x-3 mb-6">
              <img 
                src="https://storage.googleapis.com/gpt-engineer-file-uploads/0XdmvcsWipTOhZH64rufnggxIW53/uploads/1757486279593-ChatGPT Image Sep 3, 2025, 03_52_50 PM.png" 
                alt="PropEase Logo" 
                className="w-12 h-12 object-contain"
              />
              <span className="text-2xl font-bold text-gradient">PropEase</span>
            </div>
            
            <p className="text-gray-400 mb-8 text-lg leading-relaxed max-w-2xl mx-auto">
              Streamlining proposal processes with intelligent automation. 
              Making complex proposals simple and winning submissions effortless.
            </p>
          </div>

            <div className="text-center">
              <div className="flex justify-center mb-4">
                <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center">
                  <Mail className="h-6 w-6 text-primary" />
                </div>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Get in Touch</h3>
              <p className="text-gray-400 text-sm mb-2">
                <a href="mailto:contact@propease.ai" className="hover:text-primary transition-colors">
                  support@propease.ai
                </a>
              </p>
              <ContactForm trigger={
                <button className="text-primary hover:text-primary/80 transition-colors text-sm">
                  Contact Form
                </button>
              } />
            </div>
          </div>
          
          <div className="border-t border-gray-800 pt-8 text-center">
            <p className="text-gray-400 text-base">&copy; 2025 PropEase. All rights reserved.</p>
          </div>
        </footer>
    </Layout>
  );
};

export default LandingPage;
