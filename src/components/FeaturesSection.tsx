
import { Card, CardContent } from '@/components/ui/card';
import { Brain, Zap, FileText, Shield, Clock, Target, Sparkles, Rocket, Cpu, Lightbulb, Database, BarChart } from 'lucide-react';

const FeaturesSection = () => {
  const features = [
    {
      icon: Brain,
      title: "Neural RFP Analysis",
      description: "Advanced AI algorithms that understand context, nuance, and requirements with human-like comprehension.",
      gradient: "from-purple-500 to-blue-500"
    },
    {
      icon: Zap,
      title: "Lightning Extraction",
      description: "Extract hundreds of questions in seconds with our proprietary parsing technology.",
      gradient: "from-blue-500 to-cyan-500"
    },
    {
      icon: Database,
      title: "Smart Profile Memory",
      description: "Your company data learns and evolves, becoming smarter with every RFP you process.",
      gradient: "from-cyan-500 to-teal-500"
    },
    {
      icon: Shield,
      title: "Fort Knox Security",
      description: "Enterprise-grade encryption and security protocols protect your sensitive business data.",
      gradient: "from-teal-500 to-green-500"
    },
    {
      icon: Lightbulb,
      title: "Intelligent Suggestions",
      description: "AI-powered recommendations that improve your response quality and win rates.",
      gradient: "from-green-500 to-yellow-500"
    },
    {
      icon: BarChart,
      title: "Success Analytics",
      description: "Track performance, measure improvement, and optimize your proposal strategy with deep insights.",
      gradient: "from-yellow-500 to-orange-500"
    },
    {
      icon: Rocket,
      title: "Turbo Automation",
      description: "End-to-end automation that handles everything from extraction to final proposal generation.",
      gradient: "from-orange-500 to-red-500"
    },
    {
      icon: Target,
      title: "Precision Matching",
      description: "Smart algorithms match your capabilities with RFP requirements for higher success rates.",
      gradient: "from-red-500 to-pink-500"
    }
  ];

  return (
    <section className="py-32 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 gradient-bg"></div>
      <div className="absolute top-20 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl"></div>
      <div className="absolute bottom-20 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl"></div>
      
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="text-center mb-20">
          <div className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 mb-8 border border-white/20">
            <Sparkles className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium">Cutting-Edge Features</span>
          </div>
          
          <h2 className="text-4xl md:text-6xl font-bold mb-6">
            <span className="text-gradient">Supernatural</span> Capabilities
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Experience the future of RFP processing with features that push the boundaries of what's possible.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Card 
                key={index} 
                className={`group relative overflow-hidden border-0 bg-white/40 backdrop-blur-md hover-scale card-glow transition-all duration-500 hover:bg-white/60 animate-fade-in-up`}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardContent className="p-8 relative z-10">
                  <div className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-r ${feature.gradient} mb-6 group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className="h-8 w-8 text-white" />
                  </div>
                  
                  <h3 className="text-xl font-bold mb-4 group-hover:text-primary transition-colors">
                    {feature.title}
                  </h3>
                  
                  <p className="text-gray-600 leading-relaxed">
                    {feature.description}
                  </p>
                </CardContent>
                
                {/* Hover Effect */}
                <div className={`absolute inset-0 bg-gradient-to-r ${feature.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}></div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
